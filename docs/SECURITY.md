# Security model

Status: Phase 1 migrations and all 4 tenant-isolation tests pass against a local disposable Supabase Postgres 17 stack. Remote/production databases and end-to-end invite email acceptance remain unverified. See `IMPLEMENTATION_STATUS.md`.

## Tenant isolation
- All tenant data carries `restaurant_id`, including integrations, jobs, event records and audit trails where applicable.
- Derive tenant context from authenticated membership or server-resolved public QR slug. Never trust client restaurant IDs.
- Phase 1 staff reads/writes use cookie-authenticated Supabase Data API requests plus server membership/role checks, so PostgreSQL receives the user JWT. Drizzle's privileged URL is reserved for migration commands and not used for tenant CRUD.
- Scope all repository access and enforce PostgreSQL RLS with denial by default. RLS SQL has not yet run on a real database; tests must pass before isolation is called complete.
- Use restaurant-scoped unique constraints and composite foreign keys to prevent cross-tenant references.
- Every job/webhook reloads and checks resource, restaurant and connection relationships. Never substitute another tenant connection.
- Required tests: cross-tenant CRUD/export, coupon redemption, loyalty, Google destination, WhatsApp sender, background job, webhook mapping, and concurrent duplicate operations.
- Current Vitest integration coverage checks cross-tenant restaurant/branch/table reads, branch insert, restaurant update, branch delete, composite table/branch relationships, cashier branch scope, and a cross-tenant cashier assignment attempt. It skips unless a disposable Supabase project, `SUPABASE_TEST_SECRET_KEY`, and explicit `CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS=true` opt-in are configured.
- Auth callback and post-invite redirects are constrained to the application origin; invitation links use a server-side verified token and invitees set their own password after acceptance.

## Auth and business operations
Supabase Auth is for staff only. Verify membership, role, and branch permission on every server operation. Customer claim endpoints are public and need schema validation, rate limits, anti-abuse controls and generic safe errors. Coupon draw and quota reservation are server-side cryptographic and atomic. Redemption conditionally changes state and records bill/redemption/visit/loyalty in a transaction. Financial amounts are server-calculated from authoritative campaign configuration.

## Secrets and providers
Never commit credentials or log tokens/customer phone data. Browser-visible configuration must be explicitly `NEXT_PUBLIC_`. The Supabase secret key is server-only and used only for Auth Admin invitation email; tenant membership/branch writes use the authenticated user's RPC. Encrypt restaurant OAuth/WhatsApp tokens at rest; define key storage, rotation, and access before implementing integrations. Verify Meta/Razorpay webhook signatures against raw request bodies and make event processing idempotent. Google and WhatsApp failures must not roll back core billing or loyalty records.

## Data lifecycle and known risks
Retention, deletion, correction, backup, and consent audit retention need a documented legal/product policy before production. Phone normalization, consent evidence, India-specific privacy/consumer requirements, Meta messaging policy, and provider terms need validation. RLS correctness cannot be claimed until applied migration policies and database tests pass. Secrets included in the original user brief must be considered exposed and rotated.
