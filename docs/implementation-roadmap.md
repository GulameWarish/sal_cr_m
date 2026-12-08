# Implementation Roadmap

The build is intentionally sequenced so core domain rules exist before external services are connected.

1. Foundation: client/server workspace, shared API conventions, health checks and development tooling.
2. UI shell: responsive navigation, layouts, forms, tables, dialogs, notifications and design tokens.
3. Identity design: users, organizations, memberships, roles and session lifecycle.
4. Core CRM: customer profiles, tags, notes, consent and customer timeline.
5. Catalog and team: service categories, services, packages, branches and staff.
6. Scheduling: appointments, availability, booking status, reminders and conflict rules.
7. Service records: completed work, products used, notes, feedback and optional photo metadata.
8. Commerce: invoices, payments, discounts, taxes, refunds and outstanding balances.
9. Loyalty: configurable tiers, points ledger, rewards, referral rules and winner awards.
10. Marketing: segments, templates, consent checks, campaign scheduling and delivery events.
11. Operations: inventory, suppliers, purchases, stock movements and expenses.
12. Insights: dashboards, revenue reports, retention and staff performance.
13. Quality: unit, integration, authorization, tenant-isolation, accessibility and end-to-end tests.
14. Final integration: Neon credentials, migration application, storage, auth provider setup, backups and deployment.

No feature is considered complete until its UI, API validation, authorization, error states and tests are implemented.
