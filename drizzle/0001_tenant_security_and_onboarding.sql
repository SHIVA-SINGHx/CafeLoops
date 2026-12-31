ALTER TABLE public.restaurants
  ADD CONSTRAINT restaurants_created_by_auth_user_fk
  FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;
--> statement-breakpoint
ALTER TABLE public.restaurant_members
  ADD CONSTRAINT restaurant_members_user_auth_user_fk
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE public.restaurants
  ADD CONSTRAINT restaurants_business_type_check
  CHECK (business_type IN ('CAFE', 'RESTAURANT', 'BAKERY', 'OTHER'));
--> statement-breakpoint
ALTER TABLE public.restaurants
  ADD CONSTRAINT restaurants_name_length_check
  CHECK (length(trim(name)) BETWEEN 2 AND 120);
--> statement-breakpoint
ALTER TABLE public.branches
  ADD CONSTRAINT branches_field_lengths_check
  CHECK (
    length(trim(name)) BETWEEN 2 AND 120
    AND length(trim(address_line_1)) BETWEEN 3 AND 200
    AND (address_line_2 IS NULL OR length(trim(address_line_2)) <= 200)
    AND length(trim(city)) BETWEEN 2 AND 100
    AND length(trim(state)) BETWEEN 2 AND 100
    AND length(trim(postal_code)) BETWEEN 3 AND 16
    AND length(trim(timezone)) BETWEEN 3 AND 100
    AND (contact_phone IS NULL OR length(trim(contact_phone)) <= 32)
  );
--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.current_user_has_role(p_restaurant_id uuid, p_roles public.member_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_members rm
    WHERE rm.restaurant_id = p_restaurant_id
      AND rm.user_id = auth.uid()
      AND rm.active
      AND rm.role = ANY(p_roles)
  );
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.current_user_has_branch(p_restaurant_id uuid, p_branch_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_members rm
    JOIN public.member_branches mb ON mb.member_id = rm.id AND mb.restaurant_id = rm.restaurant_id
    WHERE rm.restaurant_id = p_restaurant_id
      AND mb.branch_id = p_branch_id
      AND rm.user_id = auth.uid()
      AND rm.role = 'CASHIER'
      AND rm.active
  );
$$;
--> statement-breakpoint

CREATE OR REPLACE FUNCTION public.create_restaurant_with_branch(
  p_restaurant_name text,
  p_business_type text,
  p_contact_phone text,
  p_branch_name text,
  p_address_line_1 text,
  p_address_line_2 text,
  p_city text,
  p_state text,
  p_postal_code text,
  p_timezone text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_restaurant_id uuid;
  v_email text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_business_type NOT IN ('CAFE', 'RESTAURANT', 'BAKERY', 'OTHER') THEN
    RAISE EXCEPTION 'Invalid business type' USING ERRCODE = '22023';
  END IF;
  IF length(trim(p_restaurant_name)) NOT BETWEEN 2 AND 120
     OR length(trim(p_branch_name)) NOT BETWEEN 2 AND 120
     OR length(trim(p_address_line_1)) NOT BETWEEN 3 AND 200
     OR (p_address_line_2 IS NOT NULL AND length(trim(p_address_line_2)) > 200)
     OR length(trim(p_city)) NOT BETWEEN 2 AND 100
     OR length(trim(p_state)) NOT BETWEEN 2 AND 100
     OR length(trim(p_postal_code)) NOT BETWEEN 3 AND 16
     OR (p_contact_phone IS NOT NULL AND length(trim(p_contact_phone)) > 32) THEN
    RAISE EXCEPTION 'Invalid restaurant or branch details' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = p_timezone) THEN
    RAISE EXCEPTION 'Invalid timezone' USING ERRCODE = '22023';
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = v_user_id;
  INSERT INTO public.restaurants (name, business_type, contact_email, contact_phone, created_by)
  VALUES (trim(p_restaurant_name), p_business_type, v_email, nullif(trim(p_contact_phone), ''), v_user_id)
  RETURNING id INTO v_restaurant_id;

  INSERT INTO public.restaurant_members (restaurant_id, user_id, role)
  VALUES (v_restaurant_id, v_user_id, 'OWNER');

  INSERT INTO public.branches (restaurant_id, name, address_line_1, address_line_2, city, state, postal_code, timezone, contact_phone)
  VALUES (v_restaurant_id, trim(p_branch_name), trim(p_address_line_1), nullif(trim(p_address_line_2), ''), trim(p_city), trim(p_state), trim(p_postal_code), p_timezone, nullif(trim(p_contact_phone), ''));

  RETURN v_restaurant_id;
END;
$$;
--> statement-breakpoint

REVOKE ALL ON FUNCTION public.current_user_has_role(uuid, public.member_role[]) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.current_user_has_role(uuid, public.member_role[]) TO authenticated;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.current_user_has_branch(uuid, uuid) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.current_user_has_branch(uuid, uuid) TO authenticated;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.create_restaurant_with_branch(text, text, text, text, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.create_restaurant_with_branch(text, text, text, text, text, text, text, text, text, text) TO authenticated;
--> statement-breakpoint

ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.restaurant_members ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.member_branches ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE public.dining_tables ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

CREATE POLICY restaurants_read_member ON public.restaurants
  FOR SELECT TO authenticated
  USING (public.current_user_has_role(id, ARRAY['OWNER','MANAGER','CASHIER']::public.member_role[]));
--> statement-breakpoint
CREATE POLICY restaurants_update_owner ON public.restaurants
  FOR UPDATE TO authenticated
  USING (public.current_user_has_role(id, ARRAY['OWNER']::public.member_role[]))
  WITH CHECK (public.current_user_has_role(id, ARRAY['OWNER']::public.member_role[]));
--> statement-breakpoint

CREATE POLICY restaurant_members_read_self_or_manager ON public.restaurant_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));
--> statement-breakpoint

CREATE POLICY branches_read_member ON public.branches
  FOR SELECT TO authenticated
  USING (
    public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])
    OR public.current_user_has_branch(restaurant_id, id)
  );
--> statement-breakpoint
CREATE POLICY branches_insert_manager ON public.branches
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));
--> statement-breakpoint
CREATE POLICY branches_update_manager ON public.branches
  FOR UPDATE TO authenticated
  USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]))
  WITH CHECK (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));
--> statement-breakpoint
CREATE POLICY branches_delete_owner ON public.branches
  FOR DELETE TO authenticated
  USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER']::public.member_role[]));
--> statement-breakpoint

CREATE POLICY member_branches_read_scoped ON public.member_branches
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.restaurant_members rm WHERE rm.id = member_id AND rm.user_id = auth.uid() AND rm.active)
    OR public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])
  );
--> statement-breakpoint
CREATE POLICY member_branches_manage ON public.member_branches
  FOR ALL TO authenticated
  USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]))
  WITH CHECK (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));
--> statement-breakpoint

CREATE POLICY dining_tables_read_member ON public.dining_tables
  FOR SELECT TO authenticated
  USING (
    public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[])
    OR public.current_user_has_branch(restaurant_id, branch_id)
  );
--> statement-breakpoint
CREATE POLICY dining_tables_insert_manager ON public.dining_tables
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));
--> statement-breakpoint
CREATE POLICY dining_tables_update_manager ON public.dining_tables
  FOR UPDATE TO authenticated
  USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]))
  WITH CHECK (public.current_user_has_role(restaurant_id, ARRAY['OWNER','MANAGER']::public.member_role[]));
--> statement-breakpoint
CREATE POLICY dining_tables_delete_owner ON public.dining_tables
  FOR DELETE TO authenticated
  USING (public.current_user_has_role(restaurant_id, ARRAY['OWNER']::public.member_role[]));
--> statement-breakpoint

GRANT USAGE ON SCHEMA public TO authenticated;
--> statement-breakpoint
REVOKE ALL ON public.restaurants, public.restaurant_members, public.branches, public.member_branches, public.dining_tables FROM anon, authenticated;
--> statement-breakpoint
GRANT SELECT ON public.restaurants TO authenticated;
--> statement-breakpoint
GRANT UPDATE (name, business_type, contact_email, contact_phone, logo_url, updated_at) ON public.restaurants TO authenticated;
--> statement-breakpoint
GRANT SELECT ON public.restaurant_members TO authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.branches TO authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_branches TO authenticated;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dining_tables TO authenticated;
