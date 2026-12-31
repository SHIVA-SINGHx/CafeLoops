# Architecture

Status: Phase 1 foundation, Phase 2 QR/campaign/claim, and the Phase 3 cashier billing/loyalty earning slice are implemented and locally integration-tested. Production integrations, remaining CRM/loyalty features, subscriptions and deployment remain pending; see `IMPLEMENTATION_STATUS.md`.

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
- Customers: restaurant-scoped identity, append-only consent events and public registration/claim are implemented; CRM read models remain pending.
- Rewards: campaign/reward/claim/coupon schema, manager editor, CSPRNG draw, idempotent issuance and quota/customer locking are implemented.
- Billing and loyalty: server quote and atomic cashier redemption, bill/visit records, configured earning and immutable points ledger are implemented. Point redemption/refunds remain pending.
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

Every tenant-owned relation carries `restaurant_id`. Composite unique keys and foreign keys prevent cross-tenant relationships. Current QR public routes use server-generated 192-bit random slugs, never database IDs. Migration 0003 defines QR/customer/consent/campaign/reward/coupon tables; retention choices remain open.

## Tenant and access model
Resolve active restaurant only from verified membership on the server. Public QR resolution uses a narrow anonymous security-definer function and derives venue/table display context from an active QR row; client tenant identifiers are not accepted. Staff tenant CRUD uses authenticated Supabase requests plus RLS; explicit server membership and role checks remain in actions. The Drizzle migration URL is privileged and is never used for tenant CRUD. Policies cover Phase 1 and the current Phase 2 tables; add explicit policies and tests for future tables before claiming full isolation.

OWNER manages restaurant and billing; MANAGER receives configured operational/admin scopes; CASHIER receives only assigned branch coupon and billing operations. Exact manager permissions and cashier multi-branch assignment remain open decisions.

## Data flows and API boundaries
- Public claim: `GET /scan/[slug]` resolves QR narrowly; `POST /api/public/claims` invokes a service-only RPC that re-resolves the slug, serializes campaign claims, checks limits, records consent, draws with PostgreSQL CSPRNG and atomically issues a coupon. No public tenant ID is accepted as authority.
- Cashier: authenticated route validates membership/branch, coupon, campaign, bill amount and idempotency; confirmation executes atomic transaction.
- Staff invitation: server validates owner/manager membership, uses the server-only Supabase Auth Admin client to send an invite, then calls an authenticated role-checked RPC to create membership and cashier branch assignments atomically. The verified invite callback leads to password setup and same-origin return to the team page.
- Admin CRUD: authenticated route handlers use shared Zod schemas and derive restaurant scope from membership.
- Webhooks: raw body signature verification first, then provider event mapping to restaurant-specific connection/subscription; store provider event ID idempotently before enqueueing safe processing.
- Jobs: payload includes restaurant and resource IDs, but worker reloads and verifies all relationships and active connection before processing.
- Analytics/export: tenant-scoped queries with authorization, filters, audit and bounded export.

Implemented routes include `GET /scan/[slug]` and `POST /api/public/claims`; staff pages use server actions for campaign, QR, cashier, and loyalty configuration. Other provider/webhook/job endpoints remain future contracts and must be documented when implemented.

## Integration architecture
Store encrypted restaurant-specific Meta and Google credentials with key rotation plan. Resolve sender/connection only through verified restaurant context. WhatsApp promotional sends require recorded active consent and template/window compliance. Google sync is async and cannot block financial transactions. Razorpay state derives from verified, idempotent server webhook/lookup evidence, not browser callbacks. External delivery state is distinct from business transaction state.

## Deployment and migration
Vercel hosts the Next.js app; Supabase provides Postgres/Auth; Inngest runs jobs. Separate development/preview/production projects and secrets. SQL migrations are committed, ordered, forward-only; apply through a reviewed release process and test RLS/concurrency in a disposable database before production.
