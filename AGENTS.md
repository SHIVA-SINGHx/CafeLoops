# CafeLoops agent guide

CafeLoops is a multi-tenant loyalty and customer engagement SaaS for independent restaurants. Read `docs/PROJECT_CONTEXT.md`, `docs/IMPLEMENTATION_STATUS.md`, and `docs/NEXT_STEPS.md` before work; verify them against the repository.

## Stack and architecture
- Next.js App Router, strict TypeScript, Tailwind, Supabase Auth/PostgreSQL, Drizzle, SQL migrations; modular monolith.
- Keep domain logic in modules and integrate external services through explicit adapters. PostgreSQL is the source of truth.
- Preserve existing work. Inspect files and Git state before edits. Do not add dependencies without checking package and lockfile versions.

## Tenant security
- Every tenant-owned row has `restaurant_id`; scope every query using verified server-side membership. Never trust a client restaurant ID.
- Apply PostgreSQL RLS and application authorization; Drizzle does not imply RLS. Use composite constraints where useful to prevent cross-tenant relationships.
- Enforce OWNER/MANAGER/CASHIER permissions server-side and branch scope for staff operations.
- Encrypt integration tokens at rest. Verify webhook signatures, tenant mapping, and idempotency. Never log secrets or sensitive customer data.
- Never calculate rewards, discounts, subscription state, or loyalty value on the client as authority.

## Engineering rules
- Validate inputs with shared schemas; use safe errors, rate limits, audit records, and idempotency for value-changing operations.
- Use transactions for coupon redemption, bills, and loyalty ledger writes. Keep the loyalty ledger immutable.
- Add and run relevant tests for implementation changes, including tenant isolation and concurrency. Report only tests actually run.
- Never commit secrets. `.env.example` contains names, purpose, and empty placeholders only; only `NEXT_PUBLIC_` values may reach browser code.
- Use forward-only reviewed migrations; never silently rewrite an applied migration. No destructive data or Git operations without explicit authorization.
- Work phase by phase. Phase 0 is documentation only. Do not begin Phase 1 until the user explicitly approves it.
- After meaningful work, update status, next steps, decisions, changelog, and actual test results. Review diff and Git status before handoff.

## Handoff
Follow the resume protocol in `docs/PROJECT_CONTEXT.md` and update `docs/IMPLEMENTATION_STATUS.md`, `docs/NEXT_STEPS.md`, `docs/DECISIONS.md`, and `docs/CHANGELOG.md` after meaningful work. Shared docs are the source of truth for all agents.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
