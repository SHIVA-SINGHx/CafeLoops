# Implementation status

Updated: 2026-12-31

## Repository and phases
- `/mnt/d/coding` contains many unrelated projects. CafeLoops is a new project root with no prior app implementation.
- Phase 0 documentation is complete.
- Phase 1 local foundation is implemented and verified against disposable Supabase.
- Phase 2 QR management, campaign setup, public customer claims, secure reward draw, consent recording and coupon issuance are implemented and locally verified.
- Phase 3 cashier preview/redemption, verified bills/visits, loyalty earning ledger, CRM customers list/detail, counter points redemption, and owner/manager immutable adjustments/refunds are implemented. All 11 migrations (`0000`–`0010`) are applied to the cloud Supabase database.
- Phases 4–5 are pending.
- Current Git branch is `main`, HEAD `a036df0`; Phase 2/3 changes in this working tree are uncommitted. No commit or deployment was made in this task.

## Phase 1 implementation evidence
- Added strict TypeScript Next.js App Router app, Tailwind CSS, Supabase SSR clients/session proxy, Zod validation, Drizzle schema/migrations, and npm lockfile.
- Added staff signup/sign-in/sign-out, email/invitation callback handling, invitation password setup, server-side membership/role checks, atomic restaurant + owner membership + first branch onboarding RPC, branch management, table management, and a dashboard shell with database-backed setup counts.
- `drizzle/0000_tough_longshot.sql` creates initial tables. `drizzle/0001_tenant_security_and_onboarding.sql` adds auth FKs, constraints, onboarding RPC, RLS policies, grants, and cashier branch scope.
- `drizzle/0002_typical_human_torch.sql` stores tenant-scoped staff emails and adds a role-checked RPC that atomically creates staff membership plus cashier branch assignments.
- Added a staff team page and invitation flow. `SUPABASE_SECRET_KEY` is used only in server-side Supabase Auth Admin and restricted claim RPC code; membership and branch assignment are committed by the caller's authenticated RPC. Owners can invite all roles; managers can invite cashiers only.
- Invitation setup shows a disabled state until the server-only key and `APP_URL` are configured. Existing confirmed accounts are rejected by Supabase Auth Admin; current UX reports this without granting access. Existing-account staff assignment remains unsupported.
- Added `supabase/` local CLI configuration (`supabase/config.jsonc`) and `"supabase": "^3.8.0"` dev dependency (installed with Linux binaries in WSL).
- Fixed statement ordering in unapplied baseline migration `drizzle/0000_tough_longshot.sql`: moved `CREATE UNIQUE INDEX` statements before composite `FOREIGN KEY` constraints so PostgreSQL accepts `dining_tables_branch_tenant_fk`, `member_branches_member_tenant_fk`, and `member_branches_branch_tenant_fk` (previously failed with PG error `42830`).
- All three migrations (`0000`, `0001`, `0002`) have been applied cleanly to the local disposable Supabase Postgres 17 instance (`127.0.0.1:54322`).
- All four Vitest integration tests in `tests/tenant-isolation.test.ts` passed against the local disposable Supabase stack (`http://127.0.0.1:54321`). Staff invitation email delivery/acceptance remains unverified end to end.

## Verification actually run
- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run build` — passed. Next added `incremental: true` to `tsconfig.json`; the `typecheck` script uses `--incremental false`.
- `drizzle-orm/node-postgres/migrator` against local disposable Supabase Postgres 17 (`127.0.0.1:54322`) — passed after fixing index-before-FK ordering in `drizzle/0000_tough_longshot.sql` (all three migrations applied).
- `npm run db:check` (against local disposable Postgres) — passed; migration journal/snapshots are consistent.
- `npm test` (with `CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS=true` against local disposable Supabase `http://127.0.0.1:54321`) — passed (`1 passed (1)`, `4 passed (4)`, 810ms).
- `npm run typecheck`, `npm run lint`, `npm run build`, and `npm audit --omit=dev --audit-level=moderate` — previously passed; not rerun in this session since only unapplied SQL ordering and docs changed.

## Phase 2 QR foundation evidence
- Added migrations `drizzle/0003_phase2_customers_rewards_qr.sql` through `drizzle/0006_persistent_claim_attempt_limits.sql` for tenant-scoped QR, customer, consent, campaign, reward, coupon, claim and rate-limit data with RLS/composite constraints.
- Added server-generated 192-bit opaque QR tokens, atomic role-checked QR rotation, narrow public resolution, downloadable QR images, campaign management, public customer registration and coupon reward reveal.
- Claims derive tenant from slug, normalize Indian numbers, record independent WhatsApp consent, use PostgreSQL CSPRNG weighted draw, serialize campaign quota/per-customer limits, issue unique coupons and support idempotent retries.
- Added persistent IP fingerprint rate limit (10 requests/minute). Production must run behind a trusted proxy that overwrites the forwarded client IP headers.
- Applied migrations 0003–0006 only to disposable local Supabase after runtime loopback/port guard (`127.0.0.1:54322`). `npm run db:check` passed with all seven migrations.
- `npm test` — passed (`7 passed`), including QR tenant isolation, cashier branch scope, public resolution, quota concurrency, idempotency, consent separation, customer privacy and request rate limits.
- `npm run typecheck`, `npm run lint`, and `npm run build` — passed after claim/campaign changes.
- Local production server smoke check: `/login` returned HTTP 200; invalid public QR claim returned safe HTTP 410. No real customer/coupon was created.

## Phase 3 cashier and loyalty evidence
- Added migrations `drizzle/0007_cashier_billing_loyalty.sql` through `drizzle/0009_cashier_composite_relationships.sql` for bills, coupon redemptions, verified visits, configurable loyalty programs/accounts and immutable transactions.
- Cashier portal previews the server-calculated discount/net payable, then confirms via a role/branch-checked atomic RPC. Coupon status, bill, redemption, visit and loyalty credits commit in one transaction; repeated requests are idempotent and concurrent double redemption is rejected.
- Added owner/manager loyalty earning configuration with no built-in rates. Points are credited after successful verified billing. Points redemption and refunds are not implemented; threshold/value settings are recorded for later redemption work.
- Migration 0009 adds composite coupon/customer/branch/bill constraints. All migrations 0000–0009 are applied only to local disposable Supabase behind a loopback DB guard.
- Final verification after Phase 3: the guarded local integration suite passed (7/7), `npm run db:check`, typecheck, lint and production build passed, and `npm audit --omit=dev --audit-level=moderate` reported 0 vulnerabilities. Loopback HTTP smoke checks returned 200 for `/`, `/login` and `/signup`.

## Security and configuration blockers
- Local disposable Supabase verification is done for migrations and current tenant-isolation/claim/redemption tests. All 12 migrations (`0000`–`0011`, 20 tables in `public`) are applied to the cloud Supabase project. Never run `npm test` against this cloud project.
- Deployed live to Cloudflare Workers via `vinext` at `https://cafeloops.shivakumar110045.workers.dev` (2027-01-02) with `nodejs_compat`, observability logs/traces, and 5 runtime secrets (`APP_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`). Smoke checks returned HTTP 200 for `/`, `/login`, `/signup`, `/forgot-password`.
- `CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS=true` is a manual opt-in flag; `tests/tenant-isolation.test.ts` does not automatically detect whether a URL is production. Never run it against a production project.
- `node_modules` currently contains Linux binaries installed via WSL (`@supabase/cli-linux-x64`, `@esbuild/linux-x64`); run `npm`/CLI scripts inside WSL Ubuntu unless reinstalling Windows binaries.
- Staff invites require Supabase Auth email provider configuration (or local Mailpit on `http://127.0.0.1:54324`), `APP_URL`, and a server-side `SUPABASE_SECRET_KEY`. Invitation plus membership spans an external email operation and a database RPC; if the RPC fails after email submission, the user is told access assignment failed and an owner must reconcile it.
- Configure Supabase email confirmation, password policy, and abuse controls before production.
- Integration credentials are unconfigured. Values pasted in the original prompt should be rotated.
