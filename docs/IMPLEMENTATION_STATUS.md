# Implementation status

Updated: 2026-12-31

## Repository and phases
- `/mnt/d/coding` contains many unrelated projects. CafeLoops is a new project root with no prior app implementation.
- Phase 0 documentation is complete.
- Phase 1 foundation slice is implemented; live database validation remains open.
- Phases 2–5 are pending.
- Git repository initialized on `main` with initial commit `5abc388 Initial-Commit` (tracking `origin/main`). Subsequent changes (invitation password setup, `supabase/` local config, `drizzle/0000_tough_longshot.sql` ordering fix, and doc updates) are unstaged/uncommitted.

## Phase 1 implementation evidence
- Added strict TypeScript Next.js App Router app, Tailwind CSS, Supabase SSR clients/session proxy, Zod validation, Drizzle schema/migrations, and npm lockfile.
- Added staff signup/sign-in/sign-out, email/invitation callback handling, invitation password setup, server-side membership/role checks, atomic restaurant + owner membership + first branch onboarding RPC, branch management, table management, and a dashboard shell with database-backed setup counts.
- `drizzle/0000_tough_longshot.sql` creates initial tables. `drizzle/0001_tenant_security_and_onboarding.sql` adds auth FKs, constraints, onboarding RPC, RLS policies, grants, and cashier branch scope.
- `drizzle/0002_typical_human_torch.sql` stores tenant-scoped staff emails and adds a role-checked RPC that atomically creates staff membership plus cashier branch assignments.
- Added a staff team page and invitation flow. `SUPABASE_SECRET_KEY` is used only by a server-only Supabase Auth Admin client to send invitations; membership and branch assignment are committed by the caller's authenticated RPC. Owners can invite all roles; managers can invite cashiers only.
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

## Security and configuration blockers
- Local disposable Supabase verification is done for migrations and tenant-isolation tests. Remote/staging/production Supabase projects are not configured yet.
- `CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS=true` is a manual opt-in flag; `tests/tenant-isolation.test.ts` does not automatically detect whether a URL is production. Never run it against a production project.
- `node_modules` currently contains Linux binaries installed via WSL (`@supabase/cli-linux-x64`, `@esbuild/linux-x64`); run `npm`/CLI scripts inside WSL Ubuntu unless reinstalling Windows binaries.
- Staff invites require Supabase Auth email provider configuration (or local Mailpit on `http://127.0.0.1:54324`), `APP_URL`, and a server-side `SUPABASE_SECRET_KEY`. Invitation plus membership spans an external email operation and a database RPC; if the RPC fails after email submission, the user is told access assignment failed and an owner must reconcile it.
- Configure Supabase email confirmation, password policy, and abuse controls before production.
- Integration credentials are unconfigured. Values pasted in the original prompt should be rotated.
