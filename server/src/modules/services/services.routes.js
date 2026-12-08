import { Router } from "express";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { services, serviceCategories, servicePackages, packageItems } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const servicesRouter = Router();
servicesRouter.use(requireAuth, requireCsrf);

const serviceSchema = z.object({
  name: z.string().trim().min(2).max(160),
  categoryId: z.string().uuid().optional().nullable(),
  description: z.string().max(2000).optional(),
  durationMinutes: z.coerce.number().int().min(5).max(1440).default(30),
  price: z.coerce.number().min(0).max(10000000),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  isActive: z.boolean().default(true)
});

servicesRouter.get("/", async (req, res, next) => {
  try {
    const rows = await db.select({
      id: services.id, name: services.name, description: services.description,
      categoryId: services.categoryId, categoryName: serviceCategories.name,
      durationMinutes: services.durationMinutes, price: services.price,
      taxRate: services.taxRate, isActive: services.isActive
    }).from(services).leftJoin(serviceCategories, eq(services.categoryId, serviceCategories.id))
      .where(eq(services.organizationId, req.auth.organization.id))
      .orderBy(asc(services.name));
    res.json({ data: rows });
  } catch (error) { next(error); }
});

servicesRouter.post("/", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = serviceSchema.parse(req.body);
    if (input.categoryId) {
      const [category] = await db.select({ id: serviceCategories.id }).from(serviceCategories).where(and(
        eq(serviceCategories.id, input.categoryId),
        eq(serviceCategories.organizationId, req.auth.organization.id)
      )).limit(1);
      if (!category) return res.status(400).json({ error: { code: "INVALID_CATEGORY", message: "Selected category does not belong to this salon." } });
    }
    const [created] = await db.insert(services).values({
      organizationId: req.auth.organization.id,
      categoryId: input.categoryId || null,
      name: input.name, description: input.description || null,
      durationMinutes: input.durationMinutes, price: String(input.price),
      taxRate: String(input.taxRate), isActive: input.isActive
    }).returning();
    res.status(201).json({ data: created });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

servicesRouter.patch("/:id", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = serviceSchema.partial().parse(req.body);
    const values = { ...input, updatedAt: new Date() };
    if (input.price !== undefined) values.price = String(input.price);
    if (input.taxRate !== undefined) values.taxRate = String(input.taxRate);
    if (input.categoryId === "") values.categoryId = null;

    const [updated] = await db.update(services).set(values).where(and(
      eq(services.id, req.params.id),
      eq(services.organizationId, req.auth.organization.id)
    )).returning();
    if (!updated) return res.status(404).json({ error: { code: "SERVICE_NOT_FOUND", message: "Service not found." } });
    res.json({ data: updated });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

servicesRouter.get("/categories", async (req, res, next) => {
  try {
    const rows = await db.select().from(serviceCategories)
      .where(eq(serviceCategories.organizationId, req.auth.organization.id))
      .orderBy(asc(serviceCategories.sortOrder), asc(serviceCategories.name));
    res.json({ data: rows });
  } catch (error) { next(error); }
});

servicesRouter.post("/categories", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = z.object({
      name: z.string().trim().min(2).max(120),
      description: z.string().max(1000).optional()
    }).parse(req.body);
    const [created] = await db.insert(serviceCategories).values({
      organizationId: req.auth.organization.id,
      name: input.name,
      description: input.description || null
    }).returning();
    res.status(201).json({ data: created });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

servicesRouter.get("/packages", async (req, res, next) => {
  try {
    const rows = await db.select().from(servicePackages).where(eq(servicePackages.organizationId, req.auth.organization.id));
    res.json({ data: rows });
  } catch (error) { next(error); }
});

servicesRouter.post("/packages", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = z.object({
      name: z.string().trim().min(2).max(160),
      description: z.string().max(2000).optional(),
      price: z.coerce.number().min(0),
      validityDays: z.coerce.number().int().positive().max(3650).optional(),
      serviceIds: z.array(z.string().uuid()).min(1)
    }).parse(req.body);

    const matches = await db.select({ id: services.id, name: services.name }).from(services).where(and(
      eq(services.organizationId, req.auth.organization.id)
    ));
    const validIds = new Set(matches.map((x) => x.id));
    if (input.serviceIds.some((id) => !validIds.has(id))) {
      return res.status(400).json({ error: { code: "INVALID_PACKAGE_SERVICE", message: "All package services must belong to this salon." } });
    }

    const created = await db.transaction(async (tx) => {
      const [pkg] = await tx.insert(servicePackages).values({
        organizationId: req.auth.organization.id, name: input.name,
        description: input.description || null, price: String(input.price),
        validityDays: input.validityDays ?? null
      }).returning();
      await tx.insert(packageItems).values(input.serviceIds.map((serviceId) => ({ packageId: pkg.id, serviceId })));
      return pkg;
    });
    res.status(201).json({ data: created });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});
