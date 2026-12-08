import { Router } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { expenses } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const expensesRouter = Router();
expensesRouter.use(requireAuth, requireCsrf);

const expenseSchema = z.object({
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().min(2).max(240),
  amount: z.coerce.number().positive().max(100000000),
  paymentMethod: z.enum(["cash", "upi", "card", "bank_transfer", "online", "other"]).default("cash"),
  paidAt: z.string().datetime().optional()
});

expensesRouter.get("/", async (req, res, next) => {
  try {
    const rows = await db.select().from(expenses)
      .where(eq(expenses.organizationId, req.auth.organization.id))
      .orderBy(desc(expenses.paidAt)).limit(250);
    res.json({ data: rows });
  } catch (error) { next(error); }
});

expensesRouter.post("/", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = expenseSchema.parse(req.body);
    const [created] = await db.insert(expenses).values({
      organizationId: req.auth.organization.id,
      branchId: req.auth.branch?.id ?? null,
      category: input.category, description: input.description,
      amount: String(input.amount), paymentMethod: input.paymentMethod,
      paidAt: input.paidAt ? new Date(input.paidAt) : new Date(),
      createdBy: req.auth.user.id
    }).returning();
    res.status(201).json({ data: created });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

expensesRouter.delete("/:id", requireRoles("owner", "admin"), async (req, res, next) => {
  try {
    const deleted = await db.delete(expenses).where(and(
      eq(expenses.id, req.params.id), eq(expenses.organizationId, req.auth.organization.id)
    )).returning({ id: expenses.id });
    if (!deleted.length) return res.status(404).json({ error: { code: "EXPENSE_NOT_FOUND", message: "Expense not found." } });
    res.status(204).end();
  } catch (error) { next(error); }
});
