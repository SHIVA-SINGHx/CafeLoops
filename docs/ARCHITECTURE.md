# Architecture

Status: partly implemented in Phase 1. See `IMPLEMENTATION_STATUS.md`; database application and RLS behavior remain unverified.

## HLD
Next.js App Router modular monolith: customer pages, owner dashboard, cashier portal, and server actions/route handlers call domain modules. Staff tenant CRUD currently uses the cookie-authenticated Supabase client so RLS receives the user JWT. Drizzle defines schema and migration files; its owner-level PostgreSQL connection is restricted to migration commands and is not used for tenant CRUD. Services validate input and derive tenant context from authenticated membership or verified public resources. External systems are behind adapters. Inngest handles retryable asynchronous work; PostgreSQL remains authoritative.

```mermaid
flowchart LR
  Diner --> PublicWeb[Next.js public web]
  Staff --> StaffWeb[Next.js staff web]
  PublicWeb --> Domain[Server domain modules]
  StaffWeb --> Domain
  Domain --> DB[(PostgreSQL + RLS)]
  Domain --> Auth[Supabase Auth]
  Domain --> Jobs[Inngest]
  Jobs --> Adapters[Integration adapters]
  Adapters --> WA[Restaurant WhatsApp Cloud API]
  Adapters --> Sheets[Restaurant Google Sheets]
  Domain --> Pay[Razorpay SaaS billing]
```

## Module boundaries / LLD
- Identity and restaurants: authenticated user, restaurant, membership, role and branch scope.
- Operations: branches, tables and opaque QR slugs.
- Customers: restaurant-scoped customer identity, consent history and CRM read models.
- Rewards: campaign configuration, secure draw, quotas, coupon lifecycle.
- Billing and loyalty: eligibility, atomic redemption, bill, visit and immutable points ledger.
- Integrations: separately encrypted restaurant connections, templates, sync jobs, campaign/message records and webhook inboxes.
- Subscriptions: CafeLoops plans, verified Razorpay events, entitlements and invoices.
- Analytics: read-only aggregates from verified records, always tenant and date/branch scoped.

Keep transactions in service operations. The cashier confirmation transaction must revalidate coupon/campaign/branch/bill constraints, conditionally transition coupon status, insert bill/redemption/visit and write one uniquely keyed loyalty transaction. Scratch issuance must lock or atomically reserve quota and persist outcome/coupon together. Idempotency keys must be scoped by restaurant and operation.

## ER model (conceptual, not migration evidence)
```mermaid
erDiagram
  RESTAURANT ||--o{ MEMBER : has
  RESTAURANT ||--o{ BRANCH : has
  BRANCH ||--o{ DINING_TABLE : contains
  DINING_TABLE ||--o{ QR_CODE : identifies
  RESTAURANT ||--o{ CUSTOMER : owns
  CUSTOMER ||--o{ MARKETING_CONSENT : records
  RESTAURANT ||--o{ CAMPAIGN : configures
  CAMPAIGN ||--o{ REWARD_RULE : defines
  CUSTOMER ||--o{ COUPON : receives
  CAMPAIGN ||--o{ COUPON : issues
  COUPON ||--o| REDEMPTION : redeemed_as
  CUSTOMER ||--o{ BILL : pays
  BRANCH ||--o{ BILL : records
  BILL ||--o{ LOYALTY_TRANSACTION : earns_or_uses
  CUSTOMER ||--o| LOYALTY_ACCOUNT : has
  RESTAURANT ||--o{ INTEGRATION_CONNECTION : owns
  RESTAURANT ||--o{ SUBSCRIPTION : subscribes
```

Every tenant-owned relation should carry `restaurant_id`. Use composite unique keys and composite foreign keys (for example `(restaurant_id, customer_id)`) so child relationships cannot cross tenants. Public QR routes use random slugs, never database IDs. Final table details and retention choices belong in reviewed migrations.

## Tenant and access model
Resolve active restaurant only from verified membership on the server. For public claim routes, resolve active QR slug in the database and derive restaurant/branch/table from that row; ignore client-provided tenant identifiers. Staff tenant CRUD uses authenticated Supabase requests plus RLS; explicit server membership and role checks remain in actions. The Drizzle migration URL is privileged and is never used for tenant CRUD. Current policies cover Phase 1 tables; add explicit policies for each later tenant table and pass cross-tenant tests before claiming isolation complete.

OWNER manages restaurant and billing; MANAGER receives configured operational/admin scopes; CASHIER receives only assigned branch coupon and billing operations. Exact manager permissions and cashier multi-branch assignment remain open decisions.

## Data flows and API boundaries
- Public claim: `GET /scan/[slug]` resolves QR; `POST /api/public/claims` validates customer fields, consent, abuse limits and campaign eligibility, then atomically issues reward/coupon. No public tenant ID is accepted as authority.
- Cashier: authenticated route validates membership/branch, coupon, campaign, bill amount and idempotency; confirmation executes atomic transaction.
- Staff invitation: server validates owner/manager membership, uses the server-only Supabase Auth Admin client to send an invite, then calls an authenticated role-checked RPC to create membership and cashier branch assignments atomically. The verified invite callback leads to password setup and same-origin return to the team page.
- Admin CRUD: authenticated route handlers use shared Zod schemas and derive restaurant scope from membership.
- Webhooks: raw body signature verification first, then provider event mapping to restaurant-specific connection/subscription; store provider event ID idempotently before enqueueing safe processing.
- Jobs: payload includes restaurant and resource IDs, but worker reloads and verifies all relationships and active connection before processing.
- Analytics/export: tenant-scoped queries with authorization, filters, audit and bounded export.

Endpoint names are proposed contracts, not implemented routes. Detailed request/response schemas should be settled alongside each phase.

## Integration architecture
Store encrypted restaurant-specific Meta and Google credentials with key rotation plan. Resolve sender/connection only through verified restaurant context. WhatsApp promotional sends require recorded active consent and template/window compliance. Google sync is async and cannot block financial transactions. Razorpay state derives from verified, idempotent server webhook/lookup evidence, not browser callbacks. External delivery state is distinct from business transaction state.

## Deployment and migration
Vercel hosts the Next.js app; Supabase provides Postgres/Auth; Inngest runs jobs. Separate development/preview/production projects and secrets. SQL migrations are committed, ordered, forward-only; apply through a reviewed release process and test RLS/concurrency in a disposable database before production.
