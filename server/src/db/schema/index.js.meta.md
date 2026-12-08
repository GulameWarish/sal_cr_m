# Database domain schema

The Drizzle schema is the code-first source of truth for the initial product domain.

All salon-owned data tables have an organization_id foreign key. API requests must derive the active organization from the authenticated server session and membership, not from arbitrary client-supplied IDs.

The schema includes:
- Organizations, branches, users, memberships and sessions
- Customers, staff, service categories, services and packages
- Appointments, appointment services and completed service records
- Invoices, invoice items and payments
- Loyalty tiers and point transactions
- Campaigns, recipients and marketing consents
- Products, stock movements, expenses and audit logs

Migrations are generated from this schema locally. They are applied to Neon only in the final database integration phase.
