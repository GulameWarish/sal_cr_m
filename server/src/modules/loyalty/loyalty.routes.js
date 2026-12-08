import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { customers, loyaltyTiers, loyaltyTransactions } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const loyaltyRouter = Router();
loyaltyRouter.use(requireAuth, requireCsrf);

loyaltyRouter.get("/leaderboard", async (req, res, next) => {
  try {
    const rows = await db.select({
      id: customers.id, fullName: customers.fullName, phone: customers.phone,
      totalVisits: customers.totalVisits, lifetimeSpend: customers.lifetimeSpend,
      loyaltyPoints: customers.loyaltyPoints, lastVisitAt: customers.lastVisitAt
    }).from(customers).where(and(
      eq(customers.organizationId, req.auth.organization.id),
      eq(customers.status, "active")
    )).orderBy(desc(customers.lifetimeSpend), desc(customers.totalVisits)).limit(50);
    res.json({ data: rows });
  } catch (error) { next(error); }
});

loyaltyRouter.get("/tiers", async (req, res, next) => {
  try {
    const rows = await db.select().from(loyaltyTiers).where(eq(loyaltyTiers.organizationId, req.auth.organization.id)).orderBy(desc(loyaltyTiers.minSpend));
    res.json({ data: rows });
  } catch (error) { next(error); }
});

loyaltyRouter.post("/tiers", requireRoles("owner", "admin"), async (req, res, next) => {
  try {
    const input = z.object({
      name: z.string().trim().min(2).max(80),
      minSpend: z.coerce.number().min(0),
      minVisits: z.coerce.number().int().min(0).default(0),
      badgeColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#8C8C8C"),
      rewardDescription: z.string().max(500).optional(),
      sortOrder: z.coerce.number().int().default(0)
    }).parse(req.body);
    const [created] = await db.insert(loyaltyTiers).values({
      organizationId: req.auth.organization.id,
      name: input.name, minSpend: String(input.minSpend), minVisits: input.minVisits,
      badgeColor: input.badgeColor, rewardDescription: input.rewardDescription || null,
      sortOrder: input.sortOrder
    }).returning();
    res.status(201).json({ data: created });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

loyaltyRouter.post("/customers/:customerId/adjust", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = z.object({
      points: z.number().int().refine((v) => v !== 0),
      description: z.string().trim().min(2).max(200)
    }).parse(req.body);

    const result = await db.transaction(async (tx) => {
      const [customer] = await tx.select().from(customers).where(and(
        eq(customers.id, req.params.customerId),
        eq(customers.organizationId, req.auth.organization.id)
      )).limit(1);
      if (!customer) return null;
      const nextPoints = customer.loyaltyPoints + input.points;
      if (nextPoints < 0) throw Object.assign(new Error("Points balance cannot become negative."), { code: "POINTS_NEGATIVE" });

      const [entry] = await tx.insert(loyaltyTransactions).values({
        organizationId: req.auth.organization.id,
        customerId: customer.id,
        type: input.points > 0 ? "earned" : "redeemed",
        points: input.points,
        description: input.description,
        createdBy: req.auth.user.id
      }).returning();

      await tx.update(customers).set({ loyaltyPoints: nextPoints, updatedAt: new Date() }).where(eq(customers.id, customer.id));
      return { entry, balance: nextPoints };
    });

    if (!result) return res.status(404).json({ error: { code: "CUSTOMER_NOT_FOUND", message: "Customer not found." } });
    res.status(201).json({ data: result });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    if (error.code === "POINTS_NEGATIVE") return res.status(400).json({ error: { code: error.code, message: error.message } });
    next(error);
  }
});
