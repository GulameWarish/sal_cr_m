import { Router } from "express";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import {
  db, databaseConfigured
} from "../../db/index.js";
import {
  organizations, branches, users, memberships, sessions
} from "../../db/schema/index.js";
import { createOpaqueToken, hashPassword, sha256, verifyPassword } from "../../lib/crypto.js";
import { slugify } from "../../lib/slugify.js";
import { requireAuth, requireDatabase } from "../../middleware/auth.js";

export const authRouter = Router();

const registerSchema = z.object({
  ownerName: z.string().trim().min(2).max(160),
  businessName: z.string().trim().min(2).max(180),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  password: z.string().min(10).max(128)
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
  organizationSlug: z.string().trim().min(2).max(100).optional()
});

function cookieOptions(production, maxAge) {
  return {
    httpOnly: true,
    secure: production,
    sameSite: "lax",
    path: "/",
    maxAge
  };
}

function issueCookies(res, sessionToken, csrfToken, production) {
  const maxAge = 7 * 24 * 60 * 60 * 1000;
  res.cookie("salon_session", sessionToken, cookieOptions(production, maxAge));
  res.cookie("salon_csrf", csrfToken, {
    ...cookieOptions(production, maxAge),
    httpOnly: false
  });
}

async function createSession({ userId, organizationId, branchId, req, res, production }) {
  const sessionToken = createOpaqueToken();
  const csrfToken = createOpaqueToken();
  await db.insert(sessions).values({
    userId,
    activeOrganizationId: organizationId,
    activeBranchId: branchId,
    tokenHash: sha256(sessionToken),
    csrfTokenHash: sha256(csrfToken),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    ipAddress: req.ip?.slice(0, 64),
    userAgent: req.get("user-agent")?.slice(0, 500)
  });
  issueCookies(res, sessionToken, csrfToken, production);
}

authRouter.post("/register", requireDatabase, async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const email = input.email.toLowerCase();
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length) return res.status(409).json({ error: { code: "EMAIL_EXISTS", message: "An account with this email already exists." } });

    const passwordHash = await hashPassword(input.password);
    const baseSlug = slugify(input.businessName);
    const orgSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;

    const result = await db.transaction(async (tx) => {
      const [org] = await tx.insert(organizations).values({
        name: input.businessName,
        slug: orgSlug,
        phone: input.phone || null,
        email
      }).returning();

      const [branch] = await tx.insert(branches).values({
        organizationId: org.id,
        name: "Main Branch",
        slug: "main",
        phone: input.phone || null,
        isDefault: true
      }).returning();

      const [user] = await tx.insert(users).values({
        name: input.ownerName,
        email,
        phone: input.phone || null,
        passwordHash
      }).returning({ id: users.id, name: users.name, email: users.email });

      await tx.insert(memberships).values({
        organizationId: org.id,
        userId: user.id,
        branchId: branch.id,
        role: "owner",
        status: "active"
      });

      return { org, branch, user };
    });

    await createSession({
      userId: result.user.id,
      organizationId: result.org.id,
      branchId: result.branch.id,
      req, res,
      production: process.env.NODE_ENV === "production"
    });

    res.status(201).json({
      data: {
        user: result.user,
        organization: { id: result.org.id, name: result.org.name, slug: result.org.slug },
        branch: { id: result.branch.id, name: result.branch.name },
        role: "owner"
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

authRouter.post("/login", requireDatabase, async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const email = input.email.toLowerCase();
    const [user] = await db.select().from(users).where(and(eq(users.email, email), eq(users.status, "active"))).limit(1);

    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." } });
    }

    const memberRows = await db.select({
      organizationId: memberships.organizationId,
      branchId: memberships.branchId,
      role: memberships.role,
      organizationName: organizations.name,
      organizationSlug: organizations.slug
    }).from(memberships)
      .innerJoin(organizations, eq(organizations.id, memberships.organizationId))
      .where(and(eq(memberships.userId, user.id), eq(memberships.status, "active")));

    const selected = memberRows.find((m) => !input.organizationSlug || m.organizationSlug === input.organizationSlug);
    if (!selected) return res.status(403).json({ error: { code: "NO_ACTIVE_MEMBERSHIP", message: "No active access found for this organization." } });

    await createSession({
      userId: user.id,
      organizationId: selected.organizationId,
      branchId: selected.branchId,
      req, res,
      production: process.env.NODE_ENV === "production"
    });

    await db.update(users).set({ lastLoginAt: new Date(), updatedAt: new Date() }).where(eq(users.id, user.id));

    res.json({
      data: {
        user: { id: user.id, name: user.name, email: user.email },
        organization: { id: selected.organizationId, name: selected.organizationName, slug: selected.organizationSlug },
        role: selected.role
      }
    });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

authRouter.get("/me", requireDatabase, requireAuth, async (req, res) => {
  res.json({ data: req.auth });
});

authRouter.post("/logout", requireDatabase, requireAuth, async (req, res, next) => {
  try {
    await db.delete(sessions).where(eq(sessions.id, req.auth.sessionId));
    res.clearCookie("salon_session", { path: "/" });
    res.clearCookie("salon_csrf", { path: "/" });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
