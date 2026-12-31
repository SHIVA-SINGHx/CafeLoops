# Next steps

## Finish Phase 1 foundation
1. Configure ignored `.env.local` for local development (`APP_URL=http://localhost:3000`, local Supabase URL/publishable/secret keys) and verify staff invitation email delivery via local Mailpit (`http://127.0.0.1:54324`), invite acceptance, password setup, callback, and role assignment end to end.
2. Rerun `npm run typecheck`, `npm run lint`, and `npm run build` after any runtime fixes found during end-to-end invite testing.
3. Review and stage/commit the current Phase 1 changes (including `drizzle/0000_tough_longshot.sql`, `supabase/`, and doc updates) when ready.
4. Set up a separate staging/production Supabase project later and rotate credentials included in the original brief; use local secret management, never source control.

## Phase 1 acceptance status
- [x] Migrations apply cleanly on a disposable local database (`0000`, `0001`, `0002`).
- [x] Automated cross-tenant read/write denial tests pass (4/4 in `tests/tenant-isolation.test.ts`).
- [x] Drizzle migration journal check passes (`npm run db:check`).
- [ ] Staff invitations and branch assignments verified end to end with email delivery and password setup.
- [ ] Documentation and reviewed Git diff committed when approved by user.

## Later phases
Phase 2 public claims/rewards; Phase 3 cashier/billing/loyalty; Phase 4 WhatsApp/Google; Phase 5 subscriptions/analytics/production readiness. Also resolve retention/deletion policy, phone normalization regions, and plan administration authority before relevant implementation.
