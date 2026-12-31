# Next steps

## Continue Phase 3 — browser verification and remaining business flows
1. Manually exercise local owner campaign → QR claim → cashier preview → confirmed bill → loyalty ledger in browser. Current tests cover database functions but no full browser journey.
2. Add customer point redemption only with an appropriate verification step, and implement refund/adjustment flows with immutable ledger entries.
3. Add CRM customer history and define branch campaign restrictions plus customer correction/deletion workflows.
4. Continue Phase 4 integrations and Phase 5 subscriptions/production readiness. Production still needs separate rotated credentials, provider configuration and deployment approval.

## Phase 1 follow-up (non-blocking for local Phase 2 work)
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

## Current implementation boundary
- QR management, campaign editor, public registration/claim, server-side reward draw and coupon issuance are implemented and locally integration-tested.
- Claim endpoint needs server-only `SUPABASE_SECRET_KEY`; the browser flow has not yet been manually verified.
- Cashier redemption/billing and loyalty earning are implemented. CRM, point redemption/refunds, WhatsApp/Google integrations, subscriptions, analytics, browser end-to-end verification and production deployment remain incomplete. Do not advertise CafeLoops as production-ready.

## Later phases
Phase 4 WhatsApp/Google; Phase 5 subscriptions/analytics/production readiness. Resolve retention/deletion policy, phone normalization regions, and plan administration authority before relevant implementation.
