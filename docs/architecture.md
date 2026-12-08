# Architecture & Engineering Decisions

## Product model
A salon is an organization. An organization may have multiple branches, owners/admins/managers/receptionists/staff, customers, services, bookings, invoices and campaigns. A user may belong to more than one organization.

## Application layers
- Client: React + Vite. It renders pages, calls APIs and never holds database credentials.
- Server: Express. It owns authentication, session validation, role authorization, tenant context, input validation and domain rules.
- Data access: Drizzle ORM and PostgreSQL.
- Database: Neon PostgreSQL, connected only in the final integration phase.

## Tenant security baseline
1. The server derives organization and branch from the authenticated session/membership.
2. Never accept an arbitrary organization ID as proof of access.
3. Every tenant-owned list, update and delete query must include the authenticated organization ID.
4. Validate referenced customer, branch, service, staff, invoice and product records belong to the same organization.
5. Add PostgreSQL RLS and database-level cross-tenant tests during the final integration/security phase.
6. Run tenant-isolation tests with at least two organizations before launch.

## Authentication baseline
- Passwords use scrypt with unique salts.
- Session tokens are cryptographically random and stored as SHA-256 hashes.
- Session cookie is HttpOnly; mutating authenticated requests require a CSRF token.
- Role checks are enforced in API middleware.
- Login/register endpoints need rate limiting and abuse monitoring before public production launch.

## External integrations
- WhatsApp: official Cloud API adapter sends approved templates only; credentials and approved templates must be configured by the operator.
- SMS/email: provider adapters are not connected yet.
- Payments: manual cash/UPI/card recording is supported; gateway capture/refund/webhook integration is not connected.
- Media: service photos are represented as optional URLs; secure upload/storage and signed access URLs are a final integration task.

## Money handling
Invoice calculations use integer paise, allocate discounts in paise, calculate tax per line and persist fixed two-decimal values into PostgreSQL numeric columns. Never use floating-point values as the ledger source of truth.
