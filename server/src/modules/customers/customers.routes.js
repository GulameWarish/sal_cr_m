import { Router } from "express";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { customers, auditLogs } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const customersRouter = Router();
customersRouter.use(requireAuth, requireCsrf);

const customerInput = z.object({
  fullName: z.string().trim().min(2).max(160),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(255).optional().or(z.literal("")),
  dateOfBirth: z.string().date().optional().or(z.literal("")),
  anniversaryDate: z.string().date().optional().or(z.literal("")),
  gender: z.string().max(30).optional(),
  address: z.string().max(2000).optional(),
  city: z.string().max(100).optional(),
  notes: z.string().max(5000).optional(),
  source: z.enum(["walk_in", "referral", "online", "social", "other"]).default("walk_in")
});

const normalizePhone = (value) => value.replace(/[^0-9+]/g, "");

customersRouter.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const search = String(req.query.search ?? "").trim();
    const conditions = [eq(customers.organizationId, req.auth.organization.id), eq(customers.status, "active")];

    if (search) {
      conditions.push(or(
        ilike(customers.fullName, `%${search}%`),
        ilike(customers.phone, `%${search}%`),
        ilike(customers.email, `%${search}%`)
      ));
    }

    const where = and(...conditions);
    const [items, count] = await Promise.all([
      db.select({
        id: customers.id, fullName: customers.fullName, phone: customers.phone,
        email: customers.email, city: customers.city, totalVisits: customers.totalVisits,
        lifetimeSpend: customers.lifetimeSpend, loyaltyPoints: customers.loyaltyPoints,
        lastVisitAt: customers.lastVisitAt, createdAt: customers.createdAt
      }).from(customers).where(where).orderBy(desc(customers.createdAt)).limit(limit).offset((page - 1) * limit),
      db.select({ count: sql`count(*)::int` }).from(customers).where(where)
    ]);

    res.json({ data: items, pagination: { page, limit, total: count[0].count, totalPages: Math.ceil(count[0].count / limit) } });
  } catch (error) { next(error); }
});

customersRouter.post("/", requireRoles("owner", "admin", "manager", "receptionist"), async (req, res, next) => {
  try {
    const input = customerInput.parse(req.body);
    const [customer] = await db.insert(customers).values({
      organizationId: req.auth.organization.id,
      branchId: req.auth.branch?.id ?? null,
      fullName: input.fullName,
      phone: input.phone,
      normalizedPhone: normalizePhone(input.phone),
      email: input.email || null,
      dateOfBirth: input.dateOfBirth || null,
      anniversaryDate: input.anniversaryDate || null,
      gender: input.gender || null,
      address: input.address || null,
      city: input.city || null,
      notes: input.notes || null,
      source: input.source,
      createdBy: req.auth.user.id
    }).returning();

    await db.insert(auditLogs).values({
      organizationId: req.auth.organization.id, userId: req.auth.user.id,
      action: "customer.created", entityType: "customer", entityId: customer.id
    });

    res.status(201).json({ data: customer });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    if (error.code === "23505") return res.status(409).json({ error: { code: "CUSTOMER_PHONE_EXISTS", message: "A customer with this phone number already exists." } });
    next(error);
  }
});

customersRouter.get("/:id", async (req, res, next) => {
  try {
    const [customer] = await db.select().from(customers).where(and(
      eq(customers.id, req.params.id),
      eq(customers.organizationId, req.auth.organization.id)
    )).limit(1);
    if (!customer) return res.status(404).json({ error: { code: "CUSTOMER_NOT_FOUND", message: "Customer not found." } });
    res.json({ data: customer });
  } catch (error) { next(error); }
});

customersRouter.patch("/:id", requireRoles("owner", "admin", "manager", "receptionist"), async (req, res, next) => {
  try {
    const input = customerInput.partial().parse(req.body);
    const values = { ...input, updatedAt: new Date() };
    if (input.phone) values.normalizedPhone = normalizePhone(input.phone);
    if (input.email === "") values.email = null;
    if (input.dateOfBirth === "") values.dateOfBirth = null;
    if (input.anniversaryDate === "") values.anniversaryDate = null;

    const [updated] = await db.update(customers).set(values).where(and(
      eq(customers.id, req.params.id),
      eq(customers.organizationId, req.auth.organization.id)
    )).returning();
    if (!updated) return res.status(404).json({ error: { code: "CUSTOMER_NOT_FOUND", message: "Customer not found." } });
    res.json({ data: updated });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    if (error.code === "23505") return res.status(409).json({ error: { code: "CUSTOMER_PHONE_EXISTS", message: "A customer with this phone number already exists." } });
    next(error);
  }
});

customersRouter.delete("/:id", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const [updated] = await db.update(customers).set({ status: "archived", updatedAt: new Date() }).where(and(
      eq(customers.id, req.params.id),
      eq(customers.organizationId, req.auth.organization.id)
    )).returning({ id: customers.id });
    if (!updated) return res.status(404).json({ error: { code: "CUSTOMER_NOT_FOUND", message: "Customer not found." } });
    res.status(204).end();
  } catch (error) { next(error); }
});
