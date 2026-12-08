import { Router } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { customers, invoices, invoiceItems, payments, services, products } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const billingRouter = Router();
billingRouter.use(requireAuth, requireCsrf);

const invoiceSchema = z.object({
  customerId: z.string().uuid(),
  appointmentId: z.string().uuid().optional(),
  discountAmount: z.coerce.number().min(0).default(0),
  notes: z.string().max(2000).optional(),
  items: z.array(z.object({
    description: z.string().trim().min(1).max(200),
    serviceId: z.string().uuid().optional(),
    productId: z.string().uuid().optional(),
    quantity: z.coerce.number().positive().max(1000),
    unitPrice: z.coerce.number().min(0),
    discountAmount: z.coerce.number().min(0).default(0),
    taxRate: z.coerce.number().min(0).max(100).default(0)
  })).min(1).max(50),
  payment: z.object({
    method: z.enum(["cash", "upi", "card", "bank_transfer", "online", "other"]),
    amount: z.coerce.number().positive(),
    reference: z.string().max(120).optional()
  }).optional()
});

const money = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

billingRouter.get("/", async (req, res, next) => {
  try {
    const rows = await db.select({
      id: invoices.id, invoiceNumber: invoices.invoiceNumber, status: invoices.status,
      totalAmount: invoices.totalAmount, amountPaid: invoices.amountPaid,
      balanceDue: invoices.balanceDue, createdAt: invoices.createdAt,
      customerName: customers.fullName, customerPhone: customers.phone
    }).from(invoices).innerJoin(customers, eq(invoices.customerId, customers.id))
      .where(eq(invoices.organizationId, req.auth.organization.id))
      .orderBy(desc(invoices.createdAt)).limit(200);
    res.json({ data: rows });
  } catch (error) { next(error); }
});

billingRouter.post("/", requireRoles("owner", "admin", "manager", "receptionist"), async (req, res, next) => {
  try {
    const input = invoiceSchema.parse(req.body);
    const orgId = req.auth.organization.id;
    const [customer] = await db.select({ id: customers.id }).from(customers).where(and(
      eq(customers.id, input.customerId), eq(customers.organizationId, orgId)
    )).limit(1);
    if (!customer) return res.status(400).json({ error: { code: "INVALID_CUSTOMER", message: "Customer does not belong to this salon." } });

    const serviceIds = input.items.map(item => item.serviceId).filter(Boolean);
    const productIds = input.items.map(item => item.productId).filter(Boolean);
    if (serviceIds.length) {
      const valid = await db.select({ id: services.id }).from(services).where(and(
        eq(services.organizationId, orgId), inArray(services.id, serviceIds)
      ));
      if (valid.length !== serviceIds.length) return res.status(400).json({ error: { code: "INVALID_SERVICE_REFERENCE", message: "Invoice contains a service from another salon or an unknown service." } });
    }
    if (productIds.length) {
      const valid = await db.select({ id: products.id }).from(products).where(and(
        eq(products.organizationId, orgId), inArray(products.id, productIds)
      ));
      if (valid.length !== productIds.length) return res.status(400).json({ error: { code: "INVALID_PRODUCT_REFERENCE", message: "Invoice contains a product from another salon or an unknown product." } });
    }

    const computedItems = input.items.map((item) => {
      const base = money(item.quantity * item.unitPrice);
      const discounted = Math.max(0, money(base - item.discountAmount));
      const tax = money(discounted * item.taxRate / 100);
      return { ...item, lineTotal: money(discounted + tax), taxAmount: tax };
    });

    const subtotal = money(computedItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
    const itemDiscounts = money(computedItems.reduce((sum, item) => sum + item.discountAmount, 0));
    const discountAmount = money(input.discountAmount + itemDiscounts);
    const taxAmount = money(computedItems.reduce((sum, item) => sum + item.taxAmount, 0));
    const totalAmount = Math.max(0, money(subtotal - discountAmount + taxAmount));
    const paid = input.payment ? money(input.payment.amount) : 0;

    if (paid > totalAmount) return res.status(400).json({ error: { code: "OVERPAYMENT", message: "Payment cannot exceed the invoice total." } });
    const balanceDue = money(totalAmount - paid);
    const invoiceNumber = `INV-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${Date.now().toString().slice(-6)}`;

    const created = await db.transaction(async (tx) => {
      const [invoice] = await tx.insert(invoices).values({
        organizationId: orgId, branchId: req.auth.branch?.id ?? null,
        customerId: input.customerId, appointmentId: input.appointmentId || null,
        invoiceNumber, subtotal: String(subtotal), discountAmount: String(discountAmount),
        taxAmount: String(taxAmount), totalAmount: String(totalAmount),
        amountPaid: String(paid), balanceDue: String(balanceDue),
        status: balanceDue === 0 ? "paid" : paid > 0 ? "partially_paid" : "issued",
        notes: input.notes || null, createdBy: req.auth.user.id
      }).returning();

      await tx.insert(invoiceItems).values(computedItems.map((item) => ({
        invoiceId: invoice.id, serviceId: item.serviceId || null, productId: item.productId || null,
        description: item.description, quantity: String(item.quantity),
        unitPrice: String(item.unitPrice), discountAmount: String(item.discountAmount),
        taxRate: String(item.taxRate), lineTotal: String(item.lineTotal)
      })));

      if (input.payment) {
        await tx.insert(payments).values({
          organizationId: orgId, invoiceId: invoice.id,
          method: input.payment.method, amount: String(paid),
          reference: input.payment.reference || null, receivedBy: req.auth.user.id
        });
        await tx.update(customers).set({
          lifetimeSpend: sql`${customers.lifetimeSpend} + ${paid}`,
          updatedAt: new Date()
        }).where(eq(customers.id, input.customerId));
      }

      return invoice;
    });

    res.status(201).json({ data: created });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

billingRouter.post("/:id/payments", requireRoles("owner", "admin", "manager", "receptionist"), async (req, res, next) => {
  try {
    const input = z.object({
      method: z.enum(["cash", "upi", "card", "bank_transfer", "online", "other"]),
      amount: z.coerce.number().positive(),
      reference: z.string().max(120).optional()
    }).parse(req.body);

    const result = await db.transaction(async (tx) => {
      const [invoice] = await tx.select().from(invoices).where(and(
        eq(invoices.id, req.params.id), eq(invoices.organizationId, req.auth.organization.id)
      )).for("update").limit(1);
      if (!invoice) return null;

      const nextPaid = money(Number(invoice.amountPaid) + input.amount);
      if (nextPaid > Number(invoice.totalAmount)) throw Object.assign(new Error("Payment exceeds invoice balance."), { code: "OVERPAYMENT" });
      const balance = money(Number(invoice.totalAmount) - nextPaid);

      const [payment] = await tx.insert(payments).values({
        organizationId: req.auth.organization.id, invoiceId: invoice.id,
        method: input.method, amount: String(input.amount),
        reference: input.reference || null, receivedBy: req.auth.user.id
      }).returning();

      await tx.update(invoices).set({
        amountPaid: String(nextPaid), balanceDue: String(balance),
        status: balance === 0 ? "paid" : "partially_paid", updatedAt: new Date()
      }).where(eq(invoices.id, invoice.id));

      await tx.update(customers).set({
        lifetimeSpend: sql`${customers.lifetimeSpend} + ${input.amount}`,
        updatedAt: new Date()
      }).where(eq(customers.id, invoice.customerId));

      return payment;
    });

    if (!result) return res.status(404).json({ error: { code: "INVOICE_NOT_FOUND", message: "Invoice not found." } });
    res.status(201).json({ data: result });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    if (error.code === "OVERPAYMENT") return res.status(400).json({ error: { code: error.code, message: error.message } });
    next(error);
  }
});
