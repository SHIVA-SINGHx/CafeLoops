# Changelog

## 2026-12-31 — Phase 2 QR and data foundation
- Added migration 0003 for restaurant-scoped QR codes, customers, marketing consent events, campaigns, reward rules and coupons, with RLS and composite foreign keys.
- Added server-generated 192-bit QR slugs, atomic authenticated QR rotation, restricted anonymous QR resolution, downloadable PNG codes, and the public `/scan/[slug]` venue/table page.
- Added forward-only migration 0004 after review found cashier QR visibility was broader than assigned-branch scope; added the scoped policy and regression assertion.
- Applied migrations 0003 and 0004 only to local disposable Supabase after checking API/database loopback host and ports.
- Added QR cross-tenant, cashier branch-scope and public resolver integration coverage. Local suite passed 5 tests; typecheck, lint, build and migration journal check passed.
- Customer claim, campaign configuration, reward draw, abuse controls and cashier redemption remain pending. No deployment or commit was made.

## 2026-12-31 — Phase 2 campaign and claim service
- Added migration 0005 for reward-claim records, manager campaign creation, service-only public claim RPC, campaign locking, cryptographic weighted outcomes, idempotent coupon issuance and consent events.
- Added migration 0006 for persistent request rate limits; added campaign editor and public customer claim/reveal UI.
- Local disposable migration journal now contains migrations 0000–0006. Seven integration tests passed, including concurrent quota limits, idempotent replay, consent independence, cross-tenant customer privacy and rate caps. Typecheck/lint passed.
- Production build passed; local `/login` returned 200 and invalid QR claim returned safe 410. Full owner-to-customer browser journey remains pending. No deployment or commit was made.

## 2026-12-31 — Phase 3 cashier and loyalty earning
- Added migrations 0007–0009 for bills, redemptions, verified visits, loyalty program/account/ledger, reward cashier value integrity, and composite tenant relationships.
- Added server-quoted cashier discounts and atomic, idempotent redemption that records bill, redemption, visit and loyalty credits together.
- Added owner/manager loyalty earning configuration and cashier portal. Point redemption/refunds and full browser journey remain pending.
- Final local verification: tenant integration suite 7/7, typecheck, lint, migration journal check and production build passed. No deploy or commit.

## 2027-01-02 — Deployed to Cloudflare Workers (vinext)
- Verified `vinext check` compatibility: 100% compatible (15 supported, 0 partial, 0 issues).
- Initialized `vinext` + `@cloudflare/vite-plugin` + `wrangler` (`vite.config.ts`, `wrangler.jsonc`, `package.json` scripts `dev:vinext`, `build:vinext`, `start:vinext`, `deploy:vinext`).
- Enabled `compatibility_flags: ["nodejs_compat"]` and `observability` (logs + traces) in `wrangler.jsonc`.
- Built (`npm run build:vinext`, 49s) and deployed Worker `cafeloops` to `https://cafeloops.shivakumar110045.workers.dev` (startup time 44ms).
- Uploaded 5 runtime secrets (`APP_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`) via `wrangler secret bulk`.
- Smoke check passed: `/`, `/login`, `/signup`, `/forgot-password` all returned HTTP `200`.

## 2027-01-02 — Cloud Supabase SELECT grants fix (migration 0011)
- Audited `authenticated` role privileges on Cloud Supabase and found 13 Phase 2/3 tables (`qr_codes`, `campaigns`, `reward_rules`, `customers`, `marketing_consents`, `coupons`, `reward_claims`, `bills`, `redemptions`, `visits`, `loyalty_programs`, `loyalty_accounts`, `loyalty_transactions`) lacked explicit `SELECT` grants (hidden locally by implicit defaults).
- Added and applied forward-only migration `drizzle/0011_authenticated_select_grants.sql` (`drizzle.__drizzle_migrations` count `12`), granting least-privilege `SELECT` to `authenticated` while keeping `claim_rate_limits` and `claim_request_limits` inaccessible and all writes behind RLS/RPCs.

## 2027-01-02 — Forgot password flow & clearer auth errors
- Improved `signupAction` in `src/modules/auth/actions.ts` to log Supabase error codes server-side and return safe, actionable messages (rate limit, existing account, weak password, SMTP failure).
- Added `requestPasswordResetAction`, `/forgot-password` (`src/app/forgot-password/page.tsx`, `src/components/forgot-password-form.tsx`), `"Forgot password?"` link on `/login`, `recovery` token handling in `src/app/auth/callback/route.ts`, and `supabase/templates/recovery.html` (registered in `supabase/config.jsonc`).
- Verification passed: `npm run typecheck` and `npm run lint`.

## 2027-01-02 — Phase 3 completion slice (CRM, points redemption, immutable adjustments)
- Added migration `drizzle/0010_loyalty_redemption_and_adjustments.sql` (applied to cloud Supabase on 2027-01-02 with explicit user approval; `drizzle.__drizzle_migrations` count `11`): adds `reason` and `created_by` audit columns to `loyalty_transactions`, a `BEFORE UPDATE OR DELETE` immutability trigger, atomic `redeem_loyalty_points` RPC (role/branch-checked, idempotent, server-computed discount), and `adjust_loyalty_points` RPC (`OWNER`/`MANAGER`-only, idempotent).
- Updated `src/db/schema.ts`, `src/types/database.ts`, and `drizzle/meta/_journal.json`.
- Added `redeemLoyaltyPointsAction` and `adjustLoyaltyPointsAction` to `src/modules/restaurants/loyalty-actions.ts`.
- Added `PointsRedemptionPanel` inside `/dashboard/[restaurantId]/cashier` and `LoyaltyAdjustmentForm` on customer detail.
- Added `/dashboard/[restaurantId]/customers` (CRM list with search, consent badge, visits, spend, balance) and `/dashboard/[restaurantId]/customers/[customerId]` (consent, bills, coupons, immutable loyalty ledger, and adjustment/refund form). Added Customers nav link for owners/managers.
- Verification passed: `npm run db:check`, `npm run typecheck`, `npm run lint`, and `npm run build` (18 routes).

## 2027-01-02 — Cloud Supabase migrations applied
- With explicit user approval, applied all 10 reviewed Drizzle migrations (`0000`–`0009`) to the configured fresh cloud Supabase PostgreSQL database (`20` tables created in `public`, `drizzle.__drizzle_migrations` count `10`).
- Did not run `tests/tenant-isolation.test.ts` against the cloud database.

## 2027-01-01 — Gmail SMTP invites, password generator, and cashier-only UI
- Configured `supabase/config.jsonc` with `site_url: "http://localhost:3000"`, `additional_redirect_urls` for `localhost:3000/**` and `127.0.0.1:3000/**`, custom invite email template (`supabase/templates/invite.html`), and Gmail SMTP wired through `env(SMTP_USER)`, `env(SMTP_PASS)`, and `env(SMTP_ADMIN_EMAIL)` (placeholders added to `.env.example`).
- Fixed `src/app/auth/callback/route.ts` to redirect using `process.env.APP_URL` instead of `request.url` (preventing `0.0.0.0:3000` redirects).
- Updated `/auth/set-password` to show the invitee's email, assigned role, and restaurant name, and added a CSPRNG password generator with show/hide and copy controls.
- Updated `/dashboard` and `/dashboard/[restaurantId]` to redirect `CASHIER` users directly to `/dashboard/[restaurantId]/cashier`, and hid owner navigation links from cashiers while adding a sign-out control on the cashier portal.

## 2026-12-31 — Phase 1 local disposable Supabase verification
- Started local disposable Supabase stack via WSL (`supabase/config.jsonc`, Postgres 17 on `127.0.0.1:54322`, API on `127.0.0.1:54321`).
- Caught and fixed PostgreSQL error `42830` in unapplied `drizzle/0000_tough_longshot.sql`: moved `CREATE UNIQUE INDEX` statements before composite `FOREIGN KEY` constraints.
- Applied all three Drizzle migrations (`0000`, `0001`, `0002`) cleanly to local disposable Postgres 17.
- Ran `npm run db:check` (passed).
- Ran `npm test` against local disposable Supabase with `CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS=true`: `tests/tenant-isolation.test.ts` passed (`4 passed (4)`, 810ms).

## 2026-12-31 — Phase 1 foundation slice
- Added Next.js App Router strict TypeScript app, Tailwind/ESLint tooling, cookie-based Supabase Auth clients and proxy, Zod server validation, and a locked dependency tree.
- Added Drizzle tenant schema and SQL migrations for membership/RBAC, RLS, composite tenant relationships, atomic initial restaurant onboarding, branches, and tables.
- Added `npm run db:migrate` for applying the committed migration journal to the configured database.
- Added staff invitations through a server-only Supabase Auth Admin client, owner/manager role limits, team listing, and atomic cashier branch assignment in migration 0002.
- Added invitation token verification and a password setup step with same-origin redirect validation.
- Completed owner/manager team invite form and team roster; test coverage includes cashier access restricted to assigned branches.
- Initialized a dedicated Git repository on `main`; no files are staged or committed.
- Added owner signup/login/onboarding, branch/table management, responsive dashboard shell, and a database-backed tenant-isolation integration suite.
- Typecheck, lint, production build, Drizzle generation/journal check, and production dependency audit passed. Vitest discovered one integration file and skipped all four cases because no disposable Supabase database is configured.
- Full dependency audit has four moderate development-only transitive findings in Drizzle Kit's deprecated esbuild loader chain; production audit is clean.

## 2026-12-31 — Phase 0 documentation baseline
- Added root agent guardrails and Antigravity shared rule/workflow.
- Added product context, proposed architecture/ER model, proposed decisions, implementation status, next steps, security model, and environment setup guide.
- At that point, no product code, dependencies, migrations, or tests had been added.
