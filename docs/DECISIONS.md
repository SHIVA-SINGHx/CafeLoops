# Architecture decisions

No decisions have been implemented. The following are initial proposals from the product brief, dated 2026-12-31.

| ID | Status | Decision | Alternatives / consequences |
|---|---|---|---|
| D-001 | Proposed | Start as a Next.js modular monolith. | Microservices add operational cost without a measurable need. Preserve module boundaries for later extraction. |
| D-002 | Proposed | PostgreSQL is the source of truth, with RLS and server authorization. | ORM-only scoping is insufficient; RLS access-role/context design must be proven before implementation. |
| D-003 | Proposed | Public reward claim uses QR slug and no customer account. | Less friction; requires abuse controls and safe public endpoints. |
| D-004 | Proposed | Store normalized customer phone uniqueness per restaurant; record marketing consent separately with purpose/source/time and withdrawal. | Supports independent tenant identities and consent audit. Normalization and jurisdiction requirements need definition. |
| D-005 | Proposed | Financial redemption, bill, visit and loyalty writes are one database transaction; loyalty is ledger-based. | Strong integrity; explicit idempotency and concurrency tests required. |
| D-006 | Proposed | Integrations use restaurant-specific encrypted credentials and async jobs. | Avoids cross-tenant fallbacks; requires encryption-key lifecycle and provider onboarding. |
| D-007 | Proposed | Do not invent reward or loyalty defaults. | Owner configuration required before campaigns/programs activate. |
| D-008 | Accepted for Phase 1 | Tenant CRUD uses cookie-authenticated Supabase clients so PostgreSQL RLS receives the staff JWT; Drizzle defines schema and migration files only. | A direct owner-level Drizzle connection would bypass RLS unless tenant context and database roles were configured explicitly. This keeps request CRUD on the authenticated Supabase Data API. |
| D-009 | Accepted for Phase 1 | Send staff invitations through Supabase Auth Admin from server-only code; create membership and cashier branch assignments through a role-checked authenticated RPC. | Auth email delivery and database writes cannot share a transaction. If membership creation fails after invitation submission, the UI reports the partial outcome for owner reconciliation. |
| D-010 | Accepted for Phase 2 QR slice | Generate 24-byte random QR slugs on the server; resolve them through a narrow anonymous database function that returns only venue/branch/table display names. | Avoids public internal IDs and broad anonymous table reads. QR rotation deactivates the old slug and creates the new one in a single role-checked database function. |
| D-011 | Accepted for Phase 2 | Keep customer phone uniqueness scoped by restaurant; record marketing consent as timestamped purpose/source events independent of reward registration. | Supports tenant-specific identities and consent audit. Phase 2 initially normalizes Indian mobile numbers to E.164. |
| D-012 | Accepted for Phase 2 | Execute claims via a server-only service-role RPC resolved from opaque QR slug; lock campaign rows, use PostgreSQL CSPRNG and persist idempotency keys. | Serializes campaign quota decisions; contention should be measured if usage grows. Request limits rely on trusted proxy IP headers. |
| D-013 | Accepted for Phase 3 | Confirm cashier redemption through one database transaction that conditionally consumes the coupon and records bill, redemption, verified visit, and immutable loyalty credits with idempotency. | Prevents partial billing and duplicate credits under retries/concurrency. Point redemption and refunds require separate verified ledger operations. |

Promote proposals to accepted only when validated during implementation. Record date, alternatives, and consequences for later decisions.
