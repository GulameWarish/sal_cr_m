import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { campaigns, customerConsents, customers } from "../../db/schema/index.js";
import { requireAuth, requireCsrf, requireRoles } from "../../middleware/auth.js";

export const campaignsRouter = Router();
campaignsRouter.use(requireAuth, requireCsrf);

const campaignSchema = z.object({
  name: z.string().trim().min(2).max(160),
  channel: z.enum(["whatsapp", "sms", "email"]),
  subject: z.string().max(200).optional(),
  message: z.string().trim().min(2).max(5000),
  segment: z.object({
    type: z.enum(["all", "vip", "inactive", "birthday_month", "service_interest"]).default("all"),
    daysSinceVisit: z.coerce.number().int().positive().max(730).optional()
  }).default({ type: "all" }),
  scheduledAt: z.string().datetime().optional()
});

campaignsRouter.get("/", async (req, res, next) => {
  try {
    const rows = await db.select().from(campaigns)
      .where(eq(campaigns.organizationId, req.auth.organization.id))
      .orderBy(desc(campaigns.createdAt)).limit(100);
    res.json({ data: rows });
  } catch (error) { next(error); }
});

campaignsRouter.post("/", requireRoles("owner", "admin", "manager"), async (req, res, next) => {
  try {
    const input = campaignSchema.parse(req.body);
    const [created] = await db.insert(campaigns).values({
      organizationId: req.auth.organization.id,
      name: input.name, channel: input.channel,
      subject: input.subject || null, message: input.message,
      segment: input.segment, status: input.scheduledAt ? "scheduled" : "draft",
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
      createdBy: req.auth.user.id
    }).returning();
    res.status(201).json({ data: created });
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: { code: "VALIDATION_ERROR", details: error.issues } });
    next(error);
  }
});

// Delivery providers are deliberately not invoked until official credentials and opt-in workflows are configured.
campaignsRouter.post("/:id/send", requireRoles("owner", "admin", "manager"), async (req, res) => {
  res.status(501).json({
    error: {
      code: "MESSAGING_PROVIDER_NOT_CONFIGURED",
      message: "Campaign delivery will be enabled after provider credentials, customer consent checks and delivery webhooks are configured."
    }
  });
});
