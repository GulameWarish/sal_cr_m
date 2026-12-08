import { Router } from "express";
import { and, asc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { products, inventoryMovements } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const inventoryRouter = Router();
inventoryRouter.use(requireAuth, requireCsrf);

const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  sku: z.string().trim().max(80).optional(),
  category: z.string().max(100).optional(),
  description: z.string().max(2000).optional(),
  purchasePrice: z.coerce.number().min(0).default(0),
  sellingPrice: z.coerce.number().min(0).default(0),
  minimumStock: z.coerce.number().min(0).default(0),
  openingStock: z.coerce.number().min(0).default(0),
  expiryDate: z.string().date().optional().or(z.literal(""))
});

inventoryRouter.get("/", async (req, res, next) => {
  try {
    const rows = await db.select().from(products)
      .where(eq(products.organizationId, req.auth.organization.id))
      .orderBy(asc(products.name));
    res.json({ data: rows });
  } catch (error) { next(error); }
});

inventoryRouter.get("/low-stock", async (req, res, next) => {
  try {
    const rows = await db.select().from(products).where(and(
      eq(products.organizationId, req.auth.organization.id),
      sql`${products.stockQuantity} <= ${products.minimumStock}`,
      eq(products.isActive, true)
    )).orderBy(asc(products.name));
    res.json({ data: rows });
  } catch (error) { next(error); }
});

inventoryRouter.post("/", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = productSchema.parse(req.body);
    const created = await db.transaction(async (tx) => {
      const [product] = await tx.insert(products).values({
        organizationId: req.auth.organization.id,
        branchId: req.auth.branch?.id ?? null,
        name: input.name, sku: input.sku || null, category: input.category || null,
        description: input.description || null, purchasePrice: String(input.purchasePrice),
        sellingPrice: String(input.sellingPrice), minimumStock: String(input.minimumStock),
        stockQuantity: String(input.openingStock), expiryDate: input.expiryDate || null
      }).returning();
      if (input.openingStock > 0) {
        await tx.insert(inventoryMovements).values({
          organizationId: req.auth.organization.id, branchId: req.auth.branch?.id ?? null,
          productId: product.id, type: "purchase", quantity: String(input.openingStock),
          reason: "Opening stock", createdBy: req.auth.user.id
        });
      }
      return product;
    });
    res.status(201).json({ data: created });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    if (error.code === "23505") return res.status(409).json({ error: { code: "SKU_EXISTS", message: "This SKU is already used in this salon." } });
    next(error);
  }
});

inventoryRouter.get("/movements", async (req, res, next) => {
  try {
    const rows = await db.select().from(inventoryMovements)
      .where(eq(inventoryMovements.organizationId, req.auth.organization.id))
      .orderBy(asc(inventoryMovements.createdAt)).limit(250);
    res.json({ data: rows });
  } catch (error) { next(error); }
});

inventoryRouter.post("/:id/movements", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = z.object({
      type: z.enum(["purchase", "sale", "service_use", "adjustment", "return", "damage"]),
      quantity: z.coerce.number().positive().max(100000),
      reason: z.string().max(500).optional()
    }).parse(req.body);

    const result = await db.transaction(async (tx) => {
      const [product] = await tx.select().from(products).where(and(
        eq(products.id, req.params.id), eq(products.organizationId, req.auth.organization.id)
      )).limit(1);
      if (!product) return null;

      const current = Number(product.stockQuantity);
      const delta = ["purchase", "return"].includes(input.type) ? input.quantity
        : ["sale", "service_use", "damage"].includes(input.type) ? -input.quantity
        : input.quantity - current;
      const nextStock = current + delta;
      if (nextStock < 0) throw Object.assign(new Error("Stock cannot become negative."), { code: "INSUFFICIENT_STOCK" });

      const [movement] = await tx.insert(inventoryMovements).values({
        organizationId: req.auth.organization.id,
        branchId: req.auth.branch?.id ?? null,
        productId: product.id, type: input.type,
        quantity: String(input.quantity), reason: input.reason || null,
        createdBy: req.auth.user.id
      }).returning();

      await tx.update(products).set({
        stockQuantity: String(nextStock), updatedAt: new Date()
      }).where(eq(products.id, product.id));

      return { movement, stockQuantity: nextStock };
    });

    if (!result) return res.status(404).json({ error: { code: "PRODUCT_NOT_FOUND", message: "Product not found." } });
    res.status(201).json({ data: result });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    if (error.code === "INSUFFICIENT_STOCK") return res.status(400).json({ error: { code: error.code, message: error.message } });
    next(error);
  }
});
