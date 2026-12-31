# Environment and credentials

No values are stored here. Use local ignored environment files and deployment secret stores. Never copy credentials from chat into tracked files. Rotate credentials disclosed in the original brief before use.

| Variable | Purpose / source | Needed |
|---|---|---|
| `NODE_ENV` | Runtime mode | Phase 1 |
| `APP_URL`, `NEXT_PUBLIC_APP_URL` | Canonical app URL; public value only for non-secret URL | Phase 1 |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Phase 1 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe Supabase publishable key | Phase 1 |
| `SUPABASE_TEST_SECRET_KEY` | Admin key used only by destructive tenant-isolation test fixtures against a disposable Supabase project | Phase 1 test runs only |
| `CAFELOOPS_ALLOW_DISPOSABLE_DB_TESTS` | Explicit opt-in required before integration tests create/delete test fixtures | Phase 1 test runs only; set `true` only for a disposable project |
| `SUPABASE_SECRET_KEY` | Server-only Supabase Auth Admin invite and restricted claim RPC; never expose to browser | Phase 1 invites; Phase 2 public claims |
| `DATABASE_URL` | Server-side PostgreSQL/Drizzle connection | Phase 1 |
| `ENCRYPTION_KEY` | Server-side envelope encryption for tenant integration tokens | Phase 4; define managed key lifecycle |
| `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` | Inngest event delivery and request verification | Phase 4 |
| `META_APP_ID`, `META_APP_SECRET`, `META_CONFIG_ID`, `META_WEBHOOK_VERIFY_TOKEN`, `META_GRAPH_API_VERSION` | Meta app, Embedded Signup, callback and webhook setup | Phase 4; production app review/permissions required |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Google OAuth client and exact callback | Phase 4; consent screen/scopes review as applicable |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | CafeLoops subscription checkout and verified webhooks | Phase 5 |
| `CRON_SECRET` | Authenticate any scheduled endpoint if used | Phase 4/5 |

Local setup: create Supabase project, configure allowed auth/callback URLs (including the invitation callback), configure Auth email delivery/template, place actual values in ignored `.env.local`, use least privilege, and verify no secret enters client bundles or Git. Set `DATABASE_URL` in the shell used for `npm run db:migrate`; preview and production must use distinct projects/secrets and exact provider callback URLs. Only variables prefixed `NEXT_PUBLIC_` may be exposed to browser code; those values must still be non-secret.

The product brief contained values that looked like live credentials. They are intentionally not reproduced. Treat them as exposed and rotate/revoke them. No provider setup or credential is verified.
