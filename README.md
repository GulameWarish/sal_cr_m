# Salon CRM Platform

A multi-tenant salon and beauty business management SaaS.

## Repository structure

- `client/` — React + Vite frontend.
- `server/` — Node.js + Express API, Drizzle ORM and database schema.
- `docs/` — architecture and implementation decisions.

## Current development approach

We are implementing the application source code and database schema before connecting Neon. The API and frontend must run without database credentials during the build phase.

Database connection, applying migrations, persistence verification and end-to-end tests against Neon happen in the final integration phase.

## Local setup

1. Install Node.js 22 LTS and npm.
2. Run `npm install` from the repository root.
3. Copy `server/.env.example` to `server/.env`.
4. Run `npm run dev`.
5. Open http://localhost:5173.

## Database workflow

- `npm run db:generate --workspace @salon-crm/server` — generate migration files from schema, without connecting to Neon.
- `npm run db:migrate --workspace @salon-crm/server` — apply migrations; requires `DATABASE_URL_DIRECT`.
- `npm run db:studio --workspace @salon-crm/server` — open Drizzle Studio; requires `DATABASE_URL_DIRECT`.

## Security rules

- Never commit `.env`, database URLs, passwords, API secrets or private customer data.
- Do not expose database credentials to the React client.
- Tenant-owned records must be scoped to an organization and protected by server-side authorization and PostgreSQL policies.
- The application is not production-ready until authentication, tenant isolation, migration execution, backup/restore and security tests pass.
