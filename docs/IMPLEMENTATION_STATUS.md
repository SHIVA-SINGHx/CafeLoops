# Implementation status

Updated: 2026-12-31

## Repository and phases
- `/mnt/d/coding` contains many unrelated projects. CafeLoops is a new project root with no prior app implementation.
- Phase 0 documentation is complete.
- Phase 1 foundation slice is implemented; live database validation remains open.
- Phases 2–5 are pending.
- Git repository initialized on `main`; there are no commits. All project files are untracked and ready for review/staging.

## Phase 1 implementation evidence
- Added strict TypeScript Next.js App Router app, Tailwind CSS, Supabase SSR clients/session proxy, Zod validation, Drizzle schema/migrations, and npm lockfile.
- Added staff signup/sign-in/sign-out, email confirmation callback, server-side membership/role checks, atomic restaurant + owner membership + first branch onboarding RPC, branch management, table management, and a dashboard shell with database-backed setup counts.
- `drizzle/0000_tough_longshot.sql` creates initial tables. `drizzle/0001_tenant_security_and_onboarding.sql` adds auth FKs, constraints, onboarding RPC, RLS policies, grants, and cashier branch scope.
- `drizzle/0002_typical_human_torch.sql` stores tenant-scoped staff emails and adds a role-checked RPC that atomically creates staff membership plus cashier branch assignments.
- Added a staff team page and invitation flow. `SUPABASE_SECRET_KEY` is used only by a server-only Supabase Auth Admin client to send invitations; membership and branch assignment are committed by the caller's authenticated RPC. Owners can invite all roles; managers can invite cashiers only.
- Invitation setup shows a disabled state until the server-only key and `APP_URL` are configured. Existing-account invitations may be rejected by Supabase Auth Admin; current UX reports this without granting access.
- Added four Vitest integration tests in `tests/tenant-isolation.test.ts` for tenant CRUD isolation, composite relationships, cashier branch scope, and cross-tenant assignment. They require a disposable Supabase project, `SUPABASE_TEST_SECRET_KEY`, and explicit opt-in; no Supabase credentials are configured, so they have not run against PostgreSQL.
- No migration has been applied. RLS, cashier scope, and staff invitation delivery/assignment are unverified in a running Supabase project.

## Verification actually run
- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run build` — passed. Next added `incremental: true` to `tsconfig.json`; the `typecheck` script uses `--incremental false`.
- `DATABASE_URL=postgresql://local:local@127.0.0.1:5432/cafeloops npm run db:generate` — passed for schema generation; no database connection was made.
- Same placeholder URL with `npm run db:check` — passed; migration journal/snapshots are consistent.
- `npm audit --omit=dev --audit-level=moderate` — passed, zero production dependency vulnerabilities.
- Full `npm audit --audit-level=moderate` — four moderate development-only findings from Drizzle Kit's deprecated `@esbuild-kit` / `esbuild <=0.24.2` transitive chain. A proposed override was removed because npm retained an invalid installed tree. Do not run `npm audit fix --force`; it proposes a breaking Drizzle Kit downgrade.
- `npm test` — Vitest exited successfully with 1 test file / 4 tests skipped. No test Supabase environment or explicit disposable-database opt-in was configured; isolation assertions did not execute.

## Security and configuration blockers
- No Supabase project URL/key or disposable database is configured. Apply all three migrations and run tenant tests before claiming isolation complete.
- RLS SQL has not been applied or validated by PostgreSQL.
- Staff invites require Supabase Auth email provider configuration, `APP_URL`, and a rotated server-side Supabase secret key. Invitation plus membership spans an external email operation and a database RPC; if the RPC fails after email submission, the user is told access assignment failed and an owner must reconcile it.
- Configure Supabase email confirmation, password policy, and abuse controls before production.
- Integration credentials are unconfigured. Values pasted in the original prompt should be rotated.
- The test secret is for disposable test projects only and must never be a production key.
