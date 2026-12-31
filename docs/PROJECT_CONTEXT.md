# Project context

## Product
CafeLoops (“Scan. Reward. Return.”) is a proposed SaaS for independent cafes and restaurants, initially in India. It helps venues issue QR-driven rewards, record verified visits and bills, operate loyalty programs, and communicate through each venue's own WhatsApp Business account.

## Users and business model
- Restaurant owners, managers, and cashiers use authenticated staff accounts.
- Diners use a public mobile web flow to register and claim a reward without creating an account. Marketing consent is separately optional.
- CafeLoops subscriptions are billed separately from each restaurant's WhatsApp charges.

## Core workflows
1. Owner creates a restaurant, branch, staff membership, tables, and QR codes.
2. Diner scans an unpredictable public QR slug, registers name/normalized phone/optional DOB, and separately records marketing consent.
3. Server atomically draws a configured reward and issues a unique coupon.
4. Authorized cashier validates coupon and branch, enters bill total, reviews server-calculated discount/net payable, and confirms redemption.
5. One transaction records bill, redemption, visit, and eligible immutable loyalty ledger credit.
6. Restaurant-specific integrations and background work operate only on that restaurant's data and consented recipients.

## Product decisions from brief
- No customer password/account for ordinary reward claiming.
- Phone uniqueness is per restaurant after normalization.
- Customer collection is not marketing consent.
- PostgreSQL is source of truth; integrations are restaurant-owned and isolated.
- Modular monolith first; no unsupported claims, fake metrics, or fake integration success.
- Delivery is phased; Phase 0 must be approved before Phase 1 starts.

## Handoff protocol
New agents read `AGENTS.md`, this file, `IMPLEMENTATION_STATUS.md`, and `NEXT_STEPS.md`, then relevant architecture/security sections. Inspect actual Git state and implementation before acting. Resolve documentation conflicts from evidence and update docs. After meaningful work update status, next steps, decisions, changelog, and test evidence. Save incomplete work and exact commands before ending a session.
