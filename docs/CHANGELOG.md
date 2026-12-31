# Changelog

## 2026-12-31 — Phase 1 foundation slice
- Added Next.js App Router strict TypeScript app, Tailwind/ESLint tooling, cookie-based Supabase Auth clients and proxy, Zod server validation, and a locked dependency tree.
- Added Drizzle tenant schema and SQL migrations for membership/RBAC, RLS, composite tenant relationships, atomic initial restaurant onboarding, branches, and tables.
- Added `npm run db:migrate` for applying the committed migration journal to the configured database.
- Added staff invitations through a server-only Supabase Auth Admin client, owner/manager role limits, team listing, and atomic cashier branch assignment in migration 0002.
- Initialized a dedicated Git repository on `main`; no files are staged or committed.
- Added owner signup/login/onboarding, branch/table management, responsive dashboard shell, and a database-backed tenant-isolation integration suite.
- Typecheck, lint, production build, Drizzle generation/journal check, and production dependency audit passed. PostgreSQL migrations and integration tests were not run because no Supabase database is configured.
- Full dependency audit has four moderate development-only transitive findings in Drizzle Kit's deprecated esbuild loader chain; production audit is clean.

## 2026-12-31 — Phase 0 documentation baseline
- Added root agent guardrails and Antigravity shared rule/workflow.
- Added product context, proposed architecture/ER model, proposed decisions, implementation status, next steps, security model, and environment setup guide.
- At that point, no product code, dependencies, migrations, or tests had been added.
