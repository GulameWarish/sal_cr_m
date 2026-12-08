# Salon CRM Platform

A multi-tenant salon and beauty business management SaaS.

## Project structure

- `client/` — React + Vite frontend
- `server/` — Node.js + Express API

## Development status

Phase 0: repository initialization and application foundation.

Planned stack: React, Vite, Node.js, Express, Neon PostgreSQL, Drizzle ORM and Better Auth.

## Local setup

1. Install Node.js 22 LTS and npm.
2. Run `npm install` in the repository root.
3. Copy `server/.env.example` to `server/.env`.
4. Run `npm run dev`.
5. Open http://localhost:5173.

Do not commit `.env` files, database URLs, passwords or API secrets. The application is not ready for real customer data until database migrations, authentication, tenant isolation and authorization have been implemented and tested.
