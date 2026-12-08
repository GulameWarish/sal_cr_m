# Architecture Decisions

## Product shape

A multi-tenant SaaS for independent salons and beauty businesses. One platform can serve many organizations. Each organization may have one or more branches, users, staff members and customers.

## Application layers

- Client: React + Vite. It renders screens and calls the server API. It never receives database credentials.
- Server: Express API. It owns authentication checks, authorization, tenant context, validation and business rules.
- Data layer: Drizzle ORM with PostgreSQL. Schema and migrations are authored before connecting the hosted database.
- Database: Neon PostgreSQL, connected only during the final integration phase.

## Tenant isolation

- Every tenant-owned business row carries an organization identifier.
- A user must have an active membership in an organization to access its data.
- The server derives the active organization from the authenticated session and membership; it must not trust an organization ID sent in an arbitrary request body.
- Database constraints and PostgreSQL row-level policies will provide defense in depth.
- Cross-tenant access tests are required before production.

## Security and operational requirements

- Validate inputs at API boundaries.
- Use role/permission checks on the server.
- Never log secrets, passwords, session tokens or sensitive customer data.
- Use password hashing/session security through a maintained authentication library.
- Keep environment secrets out of Git.
- Use audit events for high-impact changes such as billing, membership, staff permissions and customer record deletion.
- Add rate limits to authentication and public endpoints.
- Define backup, restore, retention and data-export procedures before launch.

## Planned domain areas

Organizations and branches; users and memberships; customers; staff and permissions; service categories and services; appointments; service records; invoices and payments; loyalty programs and transactions; campaigns and message events; products and inventory; expenses; reports; audit logs.

## Integration policy

Third-party APIs (WhatsApp, email, SMS and payment gateway) are isolated behind server-side provider adapters so the product can swap providers without rewriting core business rules.
