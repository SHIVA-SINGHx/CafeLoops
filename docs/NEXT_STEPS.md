# Next steps

## Finish Phase 1 foundation
1. Configure `DATABASE_URL` for a disposable Supabase project in ignored local env vars, then run `npm run db:migrate` to apply all three ordered migrations.
2. Run `npm test` with `SUPABASE_TEST_SECRET_KEY` and `CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS=true` set only for the disposable project. Validate RLS, onboarding, cashier branch scope, and cross-tenant assignment in PostgreSQL; record real results.
3. Configure Supabase Auth email delivery, `APP_URL`, and a rotated `SUPABASE_SECRET_KEY` in server-only local/deployment settings; validate invitation callback and role assignment end to end.
4. Fix migration/runtime findings, then rerun typecheck, lint, build, Drizzle checks, and tenant tests.
5. Review and stage the new repository files when ready; no commit has been created.
6. Rotate credentials included in the original brief; use local secret management, never source control.

## Phase 1 acceptance still open
- Migrations apply on a disposable database.
- Automated cross-tenant read/write denial tests pass.
- Staff invitations and branch assignments work with server-side RBAC.
- Lint, type checks, build, migration checks, and relevant tests pass.
- Documentation and reviewed Git diff reflect the verified implementation.

## Later phases
Phase 2 public claims/rewards; Phase 3 cashier/billing/loyalty; Phase 4 WhatsApp/Google; Phase 5 subscriptions/analytics/production readiness. Also resolve retention/deletion policy, phone normalization regions, and plan administration authority before relevant implementation.
