import { Router } from "express";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { staff, branches } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const staffRouter = Router();
staffRouter.use(requireAuth, requireCsrf);

const staffSchema = z.object({
  displayName: z.string().trim().min(2).max(160),
  phone: z.string().max(30).optional(),
  email: z.string().email().max(255).optional().or(z.literal("")),
  jobTitle: z.string().max(100).optional(),
  branchId: z.string().uuid().optional().nullable(),
  commissionRate: z.coerce.number().min(0).max(100).default(0),
  isActive: z.boolean().default(true)
});

staffRouter.get("/", async (req, res, next) => {
  try {
    const rows = await db.select({
      id: staff.id, displayName: staff.displayName, phone: staff.phone,
      email: staff.email, jobTitle: staff.jobTitle, branchId: staff.branchId,
      branchName: branches.name, commissionRate: staff.commissionRate,
      isActive: staff.isActive, joinedAt: staff.joinedAt
    }).from(staff).leftJoin(branches, eq(staff.branchId, branches.id))
      .where(eq(staff.organizationId, req.auth.organization.id))
      .orderBy(asc(staff.displayName));
    res.json({ data: rows });
  } catch (error) { next(error); }
});

staffRouter.post("/", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = staffSchema.parse(req.body);
    if (input.branchId) {
      const [branch] = await db.select({ id: branches.id }).from(branches).where(and(
        eq(branches.id, input.branchId), eq(branches.organizationId, req.auth.organization.id)
      )).limit(1);
      if (!branch) return res.status(400).json({ error: { code: "INVALID_BRANCH", message: "Branch does not belong to this salon." } });
    }
    const [created] = await db.insert(staff).values({
      organizationId: req.auth.organization.id, branchId: input.branchId || null,
      displayName: input.displayName, phone: input.phone || null,
      email: input.email || null, jobTitle: input.jobTitle || null,
      commissionRate: String(input.commissionRate), isActive: input.isActive
    }).returning();
    res.status(201).json({ data: created });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

staffRouter.patch("/:id", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = staffSchema.partial().parse(req.body);
    const values = { ...input, updatedAt: new Date() };
    if (input.commissionRate !== undefined) values.commissionRate = String(input.commissionRate);
    if (input.email === "") values.email = null;
    const [updated] = await db.update(staff).set(values).where(and(
      eq(staff.id, req.params.id), eq(staff.organizationId, req.auth.organization.id)
    )).returning();
    if (!updated) return res.status(404).json({ error: { code: "STAFF_NOT_FOUND", message: "Staff member not found." } });
    res.json({ data: updated });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});
