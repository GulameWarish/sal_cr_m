import {
  pgEnum, pgTable, uuid, varchar, text, boolean, timestamp, integer,
  numeric, date, jsonb, index, uniqueIndex
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();

export const organizationStatus = pgEnum("organization_status", ["trial", "active", "suspended", "cancelled"]);
export const membershipRole = pgEnum("membership_role", ["owner", "admin", "manager", "receptionist", "staff"]);
export const membershipStatus = pgEnum("membership_status", ["active", "invited", "suspended"]);
export const customerStatus = pgEnum("customer_status", ["active", "inactive", "archived"]);
export const appointmentStatus = pgEnum("appointment_status", ["requested", "confirmed", "checked_in", "in_progress", "completed", "cancelled", "no_show"]);
export const invoiceStatus = pgEnum("invoice_status", ["draft", "issued", "partially_paid", "paid", "void", "refunded"]);
export const paymentMethod = pgEnum("payment_method", ["cash", "upi", "card", "bank_transfer", "online", "other"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "completed", "failed", "refunded"]);
export const campaignStatus = pgEnum("campaign_status", ["draft", "scheduled", "processing", "sent", "cancelled", "failed"]);
export const campaignChannel = pgEnum("campaign_channel", ["whatsapp", "sms", "email"]);
export const inventoryMovementType = pgEnum("inventory_movement_type", ["purchase", "sale", "service_use", "adjustment", "return", "damage"]);
export const loyaltyTransactionType = pgEnum("loyalty_transaction_type", ["earned", "redeemed", "expired", "adjusted"]);
export const consentType = pgEnum("consent_type", ["whatsapp_marketing", "sms_marketing", "email_marketing", "photo_storage", "service_updates"]);

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull(),
  legalName: varchar("legal_name", { length: 180 }),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 30 }),
  website: varchar("website", { length: 255 }),
  logoUrl: text("logo_url"),
  currency: varchar("currency", { length: 3 }).default("INR").notNull(),
  timezone: varchar("timezone", { length: 80 }).default("Asia/Kolkata").notNull(),
  status: organizationStatus("status").default("trial").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [uniqueIndex("organizations_slug_uidx").on(t.slug)]);

export const branches = pgTable("branches", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 30 }),
  email: varchar("email", { length: 255 }),
  addressLine1: varchar("address_line_1", { length: 200 }),
  addressLine2: varchar("address_line_2", { length: 200 }),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 100 }),
  postalCode: varchar("postal_code", { length: 20 }),
  country: varchar("country", { length: 2 }).default("IN").notNull(),
  isDefault: boolean("is_default").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [
  uniqueIndex("branches_org_slug_uidx").on(t.organizationId, t.slug),
  index("branches_org_idx").on(t.organizationId)
]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 30 }),
  passwordHash: text("password_hash").notNull(),
  status: varchar("status", { length: 20 }).default("active").notNull(),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [uniqueIndex("users_email_uidx").on(t.email)]);

export const memberships = pgTable("memberships", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
  role: membershipRole("role").default("staff").notNull(),
  status: membershipStatus("status").default("active").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [
  uniqueIndex("memberships_org_user_uidx").on(t.organizationId, t.userId),
  index("memberships_user_idx").on(t.userId),
  index("memberships_org_idx").on(t.organizationId)
]);

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  activeOrganizationId: uuid("active_organization_id").references(() => organizations.id, { onDelete: "cascade" }),
  activeBranchId: uuid("active_branch_id").references(() => branches.id, { onDelete: "set null" }),
  tokenHash: varchar("token_hash", { length: 64 }).notNull(),
  csrfTokenHash: varchar("csrf_token_hash", { length: 64 }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: varchar("ip_address", { length: 64 }),
  userAgent: varchar("user_agent", { length: 500 }),
  createdAt: createdAt()
}, (t) => [
  uniqueIndex("sessions_token_hash_uidx").on(t.tokenHash),
  index("sessions_user_idx").on(t.userId),
  index("sessions_expiry_idx").on(t.expiresAt)
]);

export const customers = pgTable("customers", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  normalizedPhone: varchar("normalized_phone", { length: 30 }).notNull(),
  email: varchar("email", { length: 255 }),
  dateOfBirth: date("date_of_birth"),
  anniversaryDate: date("anniversary_date"),
  gender: varchar("gender", { length: 30 }),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  notes: text("notes"),
  source: varchar("source", { length: 60 }).default("walk_in"),
  status: customerStatus("status").default("active").notNull(),
  totalVisits: integer("total_visits").default(0).notNull(),
  lifetimeSpend: numeric("lifetime_spend", { precision: 12, scale: 2 }).default("0").notNull(),
  loyaltyPoints: integer("loyalty_points").default(0).notNull(),
  lastVisitAt: timestamp("last_visit_at", { withTimezone: true }),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [
  uniqueIndex("customers_org_phone_uidx").on(t.organizationId, t.normalizedPhone),
  index("customers_org_name_idx").on(t.organizationId, t.fullName),
  index("customers_org_created_idx").on(t.organizationId, t.createdAt)
]);

export const staff = pgTable("staff", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  displayName: varchar("display_name", { length: 160 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 30 }),
  jobTitle: varchar("job_title", { length: 100 }),
  commissionRate: numeric("commission_rate", { precision: 5, scale: 2 }).default("0").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  joinedAt: date("joined_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [index("staff_org_idx").on(t.organizationId), index("staff_branch_idx").on(t.branchId)]);

export const serviceCategories = pgTable("service_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  description: text("description"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [uniqueIndex("service_categories_org_name_uidx").on(t.organizationId, t.name)]);

export const services = pgTable("services", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  categoryId: uuid("category_id").references(() => serviceCategories.id, { onDelete: "set null" }),
  name: varchar("name", { length: 160 }).notNull(),
  description: text("description"),
  durationMinutes: integer("duration_minutes").default(30).notNull(),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default("0").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [index("services_org_idx").on(t.organizationId), index("services_category_idx").on(t.categoryId)]);

export const servicePackages = pgTable("service_packages", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  description: text("description"),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  validityDays: integer("validity_days"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [index("service_packages_org_idx").on(t.organizationId)]);

export const packageItems = pgTable("package_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  packageId: uuid("package_id").notNull().references(() => servicePackages.id, { onDelete: "cascade" }),
  serviceId: uuid("service_id").notNull().references(() => services.id, { onDelete: "restrict" }),
  quantity: integer("quantity").default(1).notNull()
}, (t) => [uniqueIndex("package_items_package_service_uidx").on(t.packageId, t.serviceId)]);

export const appointments = pgTable("appointments", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "restrict" }),
  staffId: uuid("staff_id").references(() => staff.id, { onDelete: "set null" }),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  status: appointmentStatus("status").default("requested").notNull(),
  notes: text("notes"),
  source: varchar("source", { length: 40 }).default("admin"),
  cancellationReason: text("cancellation_reason"),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [
  index("appointments_org_start_idx").on(t.organizationId, t.startAt),
  index("appointments_staff_time_idx").on(t.staffId, t.startAt, t.endAt),
  index("appointments_customer_idx").on(t.customerId)
]);

export const appointmentServices = pgTable("appointment_services", {
  id: uuid("id").defaultRandom().primaryKey(),
  appointmentId: uuid("appointment_id").notNull().references(() => appointments.id, { onDelete: "cascade" }),
  serviceId: uuid("service_id").notNull().references(() => services.id, { onDelete: "restrict" }),
  serviceName: varchar("service_name", { length: 160 }).notNull(),
  quantity: integer("quantity").default(1).notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
  durationMinutes: integer("duration_minutes").default(30).notNull()
}, (t) => [index("appointment_services_appointment_idx").on(t.appointmentId)]);

export const serviceRecords = pgTable("service_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  appointmentId: uuid("appointment_id").references(() => appointments.id, { onDelete: "set null" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "restrict" }),
  staffId: uuid("staff_id").references(() => staff.id, { onDelete: "set null" }),
  serviceSummary: text("service_summary").notNull(),
  productsUsed: jsonb("products_used").default([]).notNull(),
  notes: text("notes"),
  beforePhotoUrl: text("before_photo_url"),
  afterPhotoUrl: text("after_photo_url"),
  customerRating: integer("customer_rating"),
  performedAt: timestamp("performed_at", { withTimezone: true }).defaultNow().notNull(),
  createdAt: createdAt()
}, (t) => [
  index("service_records_org_customer_idx").on(t.organizationId, t.customerId, t.performedAt),
  index("service_records_appointment_idx").on(t.appointmentId)
]);

export const invoices = pgTable("invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "restrict" }),
  appointmentId: uuid("appointment_id").references(() => appointments.id, { onDelete: "set null" }),
  invoiceNumber: varchar("invoice_number", { length: 50 }).notNull(),
  status: invoiceStatus("status").default("issued").notNull(),
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
  discountAmount: numeric("discount_amount", { precision: 12, scale: 2 }).default("0").notNull(),
  taxAmount: numeric("tax_amount", { precision: 12, scale: 2 }).default("0").notNull(),
  totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
  amountPaid: numeric("amount_paid", { precision: 12, scale: 2 }).default("0").notNull(),
  balanceDue: numeric("balance_due", { precision: 12, scale: 2 }).notNull(),
  dueAt: date("due_at"),
  notes: text("notes"),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [
  uniqueIndex("invoices_org_number_uidx").on(t.organizationId, t.invoiceNumber),
  index("invoices_org_date_idx").on(t.organizationId, t.createdAt),
  index("invoices_customer_idx").on(t.customerId)
]);

export const invoiceItems = pgTable("invoice_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  invoiceId: uuid("invoice_id").notNull().references(() => invoices.id, { onDelete: "cascade" }),
  serviceId: uuid("service_id").references(() => services.id, { onDelete: "set null" }),
  productId: uuid("product_id"),
  description: varchar("description", { length: 200 }).notNull(),
  quantity: numeric("quantity", { precision: 10, scale: 2 }).default("1").notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
  discountAmount: numeric("discount_amount", { precision: 12, scale: 2 }).default("0").notNull(),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default("0").notNull(),
  lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull()
}, (t) => [index("invoice_items_invoice_idx").on(t.invoiceId)]);

export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  invoiceId: uuid("invoice_id").notNull().references(() => invoices.id, { onDelete: "restrict" }),
  method: paymentMethod("method").notNull(),
  status: paymentStatus("status").default("completed").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  reference: varchar("reference", { length: 120 }),
  notes: text("notes"),
  paidAt: timestamp("paid_at", { withTimezone: true }).defaultNow().notNull(),
  receivedBy: uuid("received_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt()
}, (t) => [index("payments_org_date_idx").on(t.organizationId, t.paidAt), index("payments_invoice_idx").on(t.invoiceId)]);

export const loyaltyTiers = pgTable("loyalty_tiers", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 80 }).notNull(),
  minSpend: numeric("min_spend", { precision: 12, scale: 2 }).default("0").notNull(),
  minVisits: integer("min_visits").default(0).notNull(),
  badgeColor: varchar("badge_color", { length: 20 }).default("#8C8C8C"),
  rewardDescription: text("reward_description"),
  sortOrder: integer("sort_order").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: createdAt()
}, (t) => [uniqueIndex("loyalty_tiers_org_name_uidx").on(t.organizationId, t.name)]);

export const loyaltyTransactions = pgTable("loyalty_transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  type: loyaltyTransactionType("type").notNull(),
  points: integer("points").notNull(),
  description: varchar("description", { length: 200 }),
  referenceType: varchar("reference_type", { length: 40 }),
  referenceId: uuid("reference_id"),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt()
}, (t) => [index("loyalty_org_customer_idx").on(t.organizationId, t.customerId, t.createdAt)]);

export const campaigns = pgTable("campaigns", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  channel: campaignChannel("channel").notNull(),
  subject: varchar("subject", { length: 200 }),
  message: text("message").notNull(),
  segment: jsonb("segment").default({ type: "all" }).notNull(),
  status: campaignStatus("status").default("draft").notNull(),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  recipientsCount: integer("recipients_count").default(0).notNull(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [index("campaigns_org_created_idx").on(t.organizationId, t.createdAt)]);

export const campaignRecipients = pgTable("campaign_recipients", {
  id: uuid("id").defaultRandom().primaryKey(),
  campaignId: uuid("campaign_id").notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 30 }).default("pending").notNull(),
  providerMessageId: varchar("provider_message_id", { length: 160 }),
  failureReason: text("failure_reason"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: createdAt()
}, (t) => [uniqueIndex("campaign_recipients_campaign_customer_uidx").on(t.campaignId, t.customerId)]);

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
  name: varchar("name", { length: 160 }).notNull(),
  sku: varchar("sku", { length: 80 }),
  category: varchar("category", { length: 100 }),
  description: text("description"),
  purchasePrice: numeric("purchase_price", { precision: 12, scale: 2 }).default("0").notNull(),
  sellingPrice: numeric("selling_price", { precision: 12, scale: 2 }).default("0").notNull(),
  stockQuantity: numeric("stock_quantity", { precision: 12, scale: 2 }).default("0").notNull(),
  minimumStock: numeric("minimum_stock", { precision: 12, scale: 2 }).default("0").notNull(),
  expiryDate: date("expiry_date"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt()
}, (t) => [
  uniqueIndex("products_org_sku_uidx").on(t.organizationId, t.sku),
  index("products_org_idx").on(t.organizationId)
]);

export const inventoryMovements = pgTable("inventory_movements", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  type: inventoryMovementType("type").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  reason: text("reason"),
  referenceType: varchar("reference_type", { length: 40 }),
  referenceId: uuid("reference_id"),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt()
}, (t) => [index("inventory_org_product_idx").on(t.organizationId, t.productId, t.createdAt)]);

export const expenses = pgTable("expenses", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  branchId: uuid("branch_id").references(() => branches.id, { onDelete: "set null" }),
  category: varchar("category", { length: 100 }).notNull(),
  description: varchar("description", { length: 240 }).notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  paymentMethod: paymentMethod("payment_method").default("cash").notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }).defaultNow().notNull(),
  receiptUrl: text("receipt_url"),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt()
}, (t) => [index("expenses_org_date_idx").on(t.organizationId, t.paidAt)]);

export const customerConsents = pgTable("customer_consents", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "cascade" }),
  type: consentType("type").notNull(),
  grantedAt: timestamp("granted_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  source: varchar("source", { length: 80 }),
  createdAt: createdAt()
}, (t) => [uniqueIndex("customer_consents_org_customer_type_uidx").on(t.organizationId, t.customerId, t.type)]);

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id").notNull().references(() => organizations.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 80 }).notNull(),
  entityType: varchar("entity_type", { length: 80 }).notNull(),
  entityId: uuid("entity_id"),
  metadata: jsonb("metadata").default({}).notNull(),
  ipAddress: varchar("ip_address", { length: 64 }),
  createdAt: createdAt()
}, (t) => [index("audit_logs_org_date_idx").on(t.organizationId, t.createdAt)]);
