import { and, eq, gt } from "drizzle-orm";
import { sessions, memberships, users, organizations, branches } from "../db/schema/index.js";
import { db, databaseConfigured } from "../db/index.js";
import { sha256 } from "../lib/crypto.js";

const SESSION_COOKIE = "salon_session";

function readCookie(req, name) {
  const raw = req.headers.cookie ?? "";
  for (const part of raw.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return null;
}

export async function requireAuth(req, res, next) {
  try {
    if (!databaseConfigured || !db) {
      return res.status(503).json({ error: { code: "DATABASE_NOT_CONFIGURED", message: "Sign-in is unavailable until final database integration." } });
    }

    const token = readCookie(req, SESSION_COOKIE);
    if (!token) return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Please sign in." } });

    const tokenHash = sha256(token);
    const rows = await db.select({
      sessionId: sessions.id,
      userId: users.id,
      name: users.name,
      email: users.email,
      organizationId: organizations.id,
      organizationName: organizations.name,
      organizationSlug: organizations.slug,
      branchId: branches.id,
      branchName: branches.name,
      role: memberships.role,
      csrfTokenHash: sessions.csrfTokenHash
    }).from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .innerJoin(memberships, and(
        eq(memberships.userId, users.id),
        eq(memberships.organizationId, sessions.activeOrganizationId),
        eq(memberships.status, "active")
      ))
      .innerJoin(organizations, eq(organizations.id, memberships.organizationId))
      .leftJoin(branches, eq(branches.id, sessions.activeBranchId))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())))
      .limit(1);

    if (!rows.length) {
      res.clearCookie(SESSION_COOKIE);
      res.clearCookie("salon_csrf");
      return res.status(401).json({ error: { code: "SESSION_EXPIRED", message: "Your session has expired. Please sign in again." } });
    }

    req.auth = {
      sessionId: rows[0].sessionId,
      user: { id: rows[0].userId, name: rows[0].name, email: rows[0].email },
      organization: { id: rows[0].organizationId, name: rows[0].organizationName, slug: rows[0].organizationSlug },
      branch: rows[0].branchId ? { id: rows[0].branchId, name: rows[0].branchName } : null,
      role: rows[0].role,
      csrfTokenHash: rows[0].csrfTokenHash
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.auth || !allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "You do not have permission to perform this action." } });
    }
    next();
  };
}

export function requireCsrf(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();

  const csrfCookie = readCookie(req, "salon_csrf");
  const csrfHeader = req.get("x-csrf-token");
  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader || sha256(csrfHeader) !== req.auth?.csrfTokenHash) {
    return res.status(403).json({ error: { code: "CSRF_INVALID", message: "The request could not be verified. Refresh and try again." } });
  }
  next();
}
