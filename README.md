# Salon & Beauty Business Management Platform

Multi-tenant salon CRM and operations platform for beauty parlours, salons and independent beauty businesses.

## Repository structure
- `client/` — React + Vite web application.
- `server/` — Node.js + Express API, auth, business modules and Drizzle schema.
- `docs/` — architecture, roadmap and operational notes.

## Build-first workflow
The project is deliberately being prepared before Neon is connected. The client, server, domain schema and migration files can be developed offline. Real persistence, account registration, tenant isolation and external integrations require the final integration phase.

## Local development
Requirements: Node.js 22 LTS and npm.

1. Run `npm install` from the repository root.
2. Copy `server/.env.example` to `server/.env`.
3. Leave database URLs blank for now.
4. Run `npm run dev`.
5. Open http://localhost:5173.
6. Select **Explore preview workspace** to inspect sample UI. Preview edits are temporary and are not saved.

## Useful commands
- `npm run dev` — run client and server.
- `npm run build` — build the React client.
- `npm test` — run server unit tests.
- `npm run db:generate --workspace @salon-crm/server` — generate migration SQL offline from Drizzle schema.
- `npm run db:check --workspace @salon-crm/server` — check database connection (requires `DATABASE_URL`).
- `npm run db:migrate --workspace @salon-crm/server` — apply migrations (requires `DATABASE_URL_DIRECT`).
- `npm run db:studio --workspace @salon-crm/server` — open Drizzle Studio (requires `DATABASE_URL_DIRECT`).

## Implemented product areas
Overview dashboard, organization/branch model, account registration/login/session foundation, customers, customer consent, services/categories/packages, appointments, service history, staff, team invitations and roles, invoices/payments, loyalty tiers/points, campaigns, WhatsApp template provider adapter, inventory/stock movements, expenses, reports, organization settings and audit logs.

## Security and production readiness
- Never commit `.env`, database URLs, API tokens or real customer data.
- The browser never receives database credentials.
- Tenant reads/writes must be scoped by the authenticated organization on the server.
- Marketing dispatch checks channel consent and uses approved WhatsApp templates.
- Payment provider integration is not enabled; manual payment recording is not a gateway charge.
- Before real customer data is used, complete Neon migrations, tenant-isolation verification, auth/CSRF review, backups, restore drill, integration tests and deployment hardening.
