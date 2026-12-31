# Security model

Status: migrations 0000–0009 and all 7 local tenant/claim/redemption integration tests pass against disposable Supabase Postgres 17. Hosted databases and end-to-end browser flow remain unverified; later integrations and subscription billing are not implemented. See `IMPLEMENTATION_STATUS.md`.

## Tenant isolation
- All tenant data carries `restaurant_id`, including integrations, jobs, event records and audit trails where applicable.
- Derive tenant context from authenticated membership or server-resolved public QR slug. Never trust client restaurant IDs.
- Phase 1 staff reads/writes use cookie-authenticated Supabase Data API requests plus server membership/role checks, so PostgreSQL receives the user JWT. Drizzle's privileged URL is reserved for migration commands and not used for tenant CRUD.
- Scope all repository access and enforce PostgreSQL RLS with denial by default. Current migrations 0000–0009 and all 7 tenant/claim/redemption integration tests pass against local disposable Supabase. Hosted databases and unimplemented integration/subscription tables are not verified.
- Use restaurant-scoped unique constraints and composite foreign keys to prevent cross-tenant references.
- Every job/webhook reloads and checks resource, restaurant and connection relationships. Never substitute another tenant connection.
- Required tests: cross-tenant CRUD/export, coupon redemption, loyalty, Google destination, WhatsApp sender, background job, webhook mapping, and concurrent duplicate operations.
- Current Vitest integration coverage checks cross-tenant restaurant/branch/table reads, branch insert, restaurant update, branch delete, composite table/branch relationships, cashier branch scope, and a cross-tenant cashier assignment attempt. It skips unless a disposable Supabase project, `SUPABASE_TEST_SECRET_KEY`, and explicit `CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS=true` opt-in are configured.
- Auth callback and post-invite redirects are constrained to the application origin; invitation links use a server-side verified token and invitees set their own password after acceptance.
- Public QR resolution uses an opaque 192-bit random slug and returns only restaurant, branch, and table display names. QR management uses an authenticated role-checked RPC; cashier QR reads are restricted to assigned branches.

## Auth and business operations
Supabase Auth is for staff only. Public claim input is validated and tenant is derived from the QR slug; a server-only service-role RPC performs the claim. Persistent IP fingerprint limiting allows 10 requests per minute. Production must run behind a trusted proxy that overwrites forwarded client IP headers. Draws use PostgreSQL CSPRNG and campaign-row locking for atomic quota/customer limits. Cashier confirmation atomically records coupon redemption, bill, verified visit and loyalty earning; point redemption and refunds remain pending.

## Secrets and providers
Never commit credentials or log tokens/customer phone data. Browser-visible configuration must be explicitly `NEXT_PUBLIC_`. The Supabase secret key is server-only and used for Auth Admin invitations and the restricted claim RPC; tenant membership/branch writes use authenticated user RPCs. Encrypt restaurant OAuth/WhatsApp tokens at rest; define key storage, rotation and access before implementing integrations. Verify Meta/Razorpay webhook signatures against raw request bodies and make event processing idempotent. Google and WhatsApp failures must not roll back core billing or loyalty records.

## Data lifecycle and known risks
Retention, deletion, correction, backup, and consent audit retention need a documented legal/product policy before production. Phone normalization currently assumes Indian mobile numbers; applicable privacy/consumer requirements and provider terms need validation. Local RLS/claim tests pass for current tables; future tables need policies/tests. Secrets included in the original user brief must be considered exposed and rotated.
