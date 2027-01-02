-- Least-privilege SELECT grants for Phase 2 & 3 tables protected by PostgreSQL RLS.
-- Writes to these tables remain restricted to role-checked SECURITY DEFINER RPCs.
-- claim_rate_limits and claim_request_limits intentionally remain inaccessible to anon/authenticated.

REVOKE ALL ON public.qr_codes,
  public.campaigns,
  public.reward_rules,
  public.customers,
  public.marketing_consents,
  public.coupons,
  public.reward_claims,
  public.bills,
  public.redemptions,
  public.visits,
  public.loyalty_programs,
  public.loyalty_accounts,
  public.loyalty_transactions
FROM anon, authenticated;--> statement-breakpoint

GRANT SELECT ON public.qr_codes,
  public.campaigns,
  public.reward_rules,
  public.customers,
  public.marketing_consents,
  public.coupons,
  public.reward_claims,
  public.bills,
  public.redemptions,
  public.visits,
  public.loyalty_programs,
  public.loyalty_accounts,
  public.loyalty_transactions
TO authenticated;
