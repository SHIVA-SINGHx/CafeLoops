# Changelog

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
