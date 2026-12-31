DROP POLICY qr_codes_read_staff ON public.qr_codes;--> statement-breakpoint
CREATE POLICY qr_codes_read_staff ON public.qr_codes
  FOR SELECT TO authenticated
  USING (
    public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])
    OR public.current_user_has_branch(restaurant_id, branch_id)
  );
