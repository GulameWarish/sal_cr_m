import { Router } from "express";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import { appointments, customers, expenses, invoices, payments, services, products } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const reportsRouter = Router();
reportsRouter.use(requireAuth, requireCsrf);

function periodRange(period) {
  const end = new Date();
  const start = new Date(end);
  if (period === "today") start.setHours(0, 0, 0, 0);
  else if (period === "week") start.setDate(start.getDate() - 7);
  else if (period === "year") start.setMonth(0, 1), start.setHours(0, 0, 0, 0);
  else start.setDate(1), start.setHours(0, 0, 0, 0);
  return { start, end };
}

reportsRouter.get("/dashboard", async (req, res, next) => {
  try {
    const orgId = req.auth.organization.id;
    const { start, end } = periodRange(String(req.query.period || "month"));
    const [customerCount, bookingCount, revenueRows, expenseRows, lowStockRows] = await Promise.all([
      db.select({ count: sql`count(*)::int` }).from(customers).where(and(eq(customers.organizationId, orgId), eq(customers.status, "active"))),
      db.select({ count: sql`count(*)::int` }).from(appointments).where(and(eq(appointments.organizationId, orgId), gte(appointments.startAt, start), lt(appointments.startAt, end))),
      db.select({ total: sql`coalesce(sum(${payments.amount}), 0)` }).from(payments).where(and(eq(payments.organizationId, orgId), eq(payments.status, "completed"), gte(payments.paidAt, start), lt(payments.paidAt, end))),
      db.select({ total: sql`coalesce(sum(${expenses.amount}), 0)` }).from(expenses).where(and(eq(expenses.organizationId, orgId), gte(expenses.paidAt, start), lt(expenses.paidAt, end))),
      db.select({ count: sql`count(*)::int` }).from(products).where(and(eq(products.organizationId, orgId), eq(products.isActive, true), sql`${products.stockQuantity} <= ${products.minimumStock}`))
    ]);

    res.json({
      data: {
        customers: customerCount[0].count,
        bookings: bookingCount[0].count,
        revenue: Number(revenueRows[0].total),
        expenses: Number(expenseRows[0].total),
        estimatedOperatingSurplus: Number(revenueRows[0].total) - Number(expenseRows[0].total),
        lowStockProducts: lowStockRows[0].count,
        period: { start, end }
      }
    });
  } catch (error) { next(error); }
});

reportsRouter.get("/revenue", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const orgId = req.auth.organization.id;
    const { start, end } = periodRange(String(req.query.period || "month"));
    const rows = await db.select({
      method: payments.method,
      total: sql`coalesce(sum(${payments.amount}), 0)`,
      count: sql`count(*)::int`
    }).from(payments).where(and(
      eq(payments.organizationId, orgId),
      eq(payments.status, "completed"),
      gte(payments.paidAt, start),
      lt(payments.paidAt, end)
    )).groupBy(payments.method);
    res.json({ data: rows, period: { start, end } });
  } catch (error) { next(error); }
});
