# Next steps

## Finish Phase 3 rollout & move to Phase 4
1. Explicitly approve applying `drizzle/0010_loyalty_redemption_and_adjustments.sql` to the cloud Supabase database so points redemption and immutable adjustments go live.
2. Manually test the end-to-end browser journey (campaign → QR claim → cashier coupon redemption → Customers CRM → points redemption → refund/adjustment ledger entry).
3. Move to **Phase 4** (WhatsApp Cloud API & Google Sheets integrations with encrypted tenant credentials and background jobs) when ready.
4. Move to **Phase 5** (Razorpay SaaS subscriptions, analytics, security hardening & production deployment).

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
