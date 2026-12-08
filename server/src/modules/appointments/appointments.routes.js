import { Router } from "express";
import { and, desc, eq, gt, inArray, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { appointments, appointmentServices, customers, staff, services, serviceRecords } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const appointmentsRouter = Router();
appointmentsRouter.use(requireAuth, requireCsrf);

const createSchema = z.object({
  customerId: z.string().uuid(),
  staffId: z.string().uuid().optional().nullable(),
  startAt: z.string().datetime(),
  serviceIds: z.array(z.string().uuid()).min(1).max(12),
  notes: z.string().max(3000).optional()
});

const activeStatuses = ["requested", "confirmed", "checked_in", "in_progress"];

appointmentsRouter.get("/", async (req, res, next) => {
  try {
    const conditions = [eq(appointments.organizationId, req.auth.organization.id)];
    if (req.query.from) conditions.push(gt(appointments.endAt, new Date(String(req.query.from))));
    if (req.query.to) conditions.push(lt(appointments.startAt, new Date(String(req.query.to))));
    const rows = await db.select({
      id: appointments.id, startAt: appointments.startAt, endAt: appointments.endAt,
      status: appointments.status, notes: appointments.notes,
      customerId: customers.id, customerName: customers.fullName, customerPhone: customers.phone,
      staffId: staff.id, staffName: staff.displayName
    }).from(appointments)
      .innerJoin(customers, eq(appointments.customerId, customers.id))
      .leftJoin(staff, eq(appointments.staffId, staff.id))
      .where(and(...conditions)).orderBy(desc(appointments.startAt)).limit(250);
    const itemRows = rows.length ? await db.select({
      appointmentId: appointmentServices.appointmentId,
      serviceName: appointmentServices.serviceName
    }).from(appointmentServices).where(inArray(appointmentServices.appointmentId, rows.map(x => x.id))) : [];
    const serviceMap = new Map();
    for (const item of itemRows) {
      serviceMap.set(item.appointmentId, [...(serviceMap.get(item.appointmentId) || []), item.serviceName]);
    }
    res.json({ data: rows.map(row => ({ ...row, serviceName: (serviceMap.get(row.id) || []).join(", ") })) });
  } catch (error) { next(error); }
});

appointmentsRouter.post("/", requireRoles("owner", "admin", "manager", "receptionist"), async (req, res, next) => {
  try {
    const input = createSchema.parse(req.body);
    const orgId = req.auth.organization.id;

    const [customer] = await db.select({ id: customers.id }).from(customers).where(and(
      eq(customers.id, input.customerId), eq(customers.organizationId, orgId), eq(customers.status, "active")
    )).limit(1);
    if (!customer) return res.status(400).json({ error: { code: "INVALID_CUSTOMER", message: "Customer does not belong to this salon." } });

    if (input.staffId) {
      const [member] = await db.select({ id: staff.id }).from(staff).where(and(
        eq(staff.id, input.staffId), eq(staff.organizationId, orgId), eq(staff.isActive, true)
      )).limit(1);
      if (!member) return res.status(400).json({ error: { code: "INVALID_STAFF", message: "Staff member does not belong to this salon." } });
    }

    const selectedServices = await db.select({
      id: services.id, name: services.name, price: services.price, durationMinutes: services.durationMinutes
    }).from(services).where(and(eq(services.organizationId, orgId), inArray(services.id, input.serviceIds), eq(services.isActive, true)));

    if (selectedServices.length !== input.serviceIds.length) {
      return res.status(400).json({ error: { code: "INVALID_SERVICE", message: "One or more services are unavailable for this salon." } });
    }

    const totalMinutes = selectedServices.reduce((sum, item) => sum + item.durationMinutes, 0);
    const startAt = new Date(input.startAt);
    const endAt = new Date(startAt.getTime() + totalMinutes * 60_000);

    if (input.staffId) {
      const conflicts = await db.select({ id: appointments.id }).from(appointments).where(and(
        eq(appointments.organizationId, orgId),
        eq(appointments.staffId, input.staffId),
        inArray(appointments.status, activeStatuses),
        lt(appointments.startAt, endAt),
        gt(appointments.endAt, startAt)
      )).limit(1);
      if (conflicts.length) return res.status(409).json({ error: { code: "STAFF_TIME_CONFLICT", message: "This staff member already has an appointment in that time range." } });
    }

    const created = await db.transaction(async (tx) => {
      const [appointment] = await tx.insert(appointments).values({
        organizationId: orgId, branchId: req.auth.branch?.id ?? null,
        customerId: input.customerId, staffId: input.staffId || null,
        startAt, endAt, notes: input.notes || null,
        createdBy: req.auth.user.id, status: "confirmed"
      }).returning();

      await tx.insert(appointmentServices).values(selectedServices.map((service) => ({
        appointmentId: appointment.id, serviceId: service.id,
        serviceName: service.name, unitPrice: service.price,
        durationMinutes: service.durationMinutes, quantity: 1
      })));

      return appointment;
    });

    res.status(201).json({ data: { ...created, durationMinutes: totalMinutes } });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

appointmentsRouter.patch("/:id/status", requireRoles("owner", "admin", "manager", "receptionist", "staff"), async (req, res, next) => {
  try {
    const input = z.object({
      status: z.enum(["requested", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]),
      notes: z.string().max(3000).optional(),
      cancellationReason: z.string().max(1000).optional()
    }).parse(req.body);

    const result = await db.transaction(async (tx) => {
      const [current] = await tx.select().from(appointments).where(and(
        eq(appointments.id, req.params.id),
        eq(appointments.organizationId, req.auth.organization.id)
      )).for("update").limit(1);

      if (!current) return { notFound: true };

      if (req.auth.role === "staff") {
        const [assigned] = await tx.select({ id: staff.id }).from(staff).where(and(
          eq(staff.id, current.staffId),
          eq(staff.userId, req.auth.user.id),
          eq(staff.organizationId, req.auth.organization.id),
          eq(staff.isActive, true)
        )).limit(1);
        if (!assigned) return { forbidden: true };
      }

      const [updated] = await tx.update(appointments).set({
        status: input.status,
        notes: input.notes ?? current.notes,
        cancellationReason: input.cancellationReason ?? current.cancellationReason,
        updatedAt: new Date()
      }).where(eq(appointments.id, current.id)).returning();

      if (input.status === "completed" && current.status !== "completed") {
        const [existingRecord] = await tx.select({ id: serviceRecords.id }).from(serviceRecords)
          .where(eq(serviceRecords.appointmentId, current.id)).limit(1);

        if (!existingRecord) {
          const serviceList = await tx.select({ name: appointmentServices.serviceName })
            .from(appointmentServices).where(eq(appointmentServices.appointmentId, current.id));
          await tx.insert(serviceRecords).values({
            organizationId: current.organizationId,
            appointmentId: current.id,
            customerId: current.customerId,
            staffId: current.staffId,
            serviceSummary: serviceList.map(item => item.name).join(", ") || "Completed salon service",
            performedAt: new Date()
          });
          await tx.update(customers).set({
            totalVisits: sql`${customers.totalVisits} + 1`,
            lastVisitAt: new Date(),
            updatedAt: new Date()
          }).where(eq(customers.id, current.customerId));
        }
      }

      return { updated };
    });

    if (result.notFound) return res.status(404).json({ error: { code: "APPOINTMENT_NOT_FOUND", message: "Appointment not found." } });
    if (result.forbidden) return res.status(403).json({ error: { code: "APPOINTMENT_ACCESS_DENIED", message: "You can only update appointments assigned to you." } });
    res.json({ data: result.updated });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});
