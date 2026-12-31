ALTER TABLE "restaurant_members" ADD COLUMN "email" text;--> statement-breakpoint
CREATE UNIQUE INDEX "restaurant_members_restaurant_email_uq" ON "restaurant_members" USING btree ("restaurant_id",lower("email")) WHERE "restaurant_members"."email" IS NOT NULL;--> statement-breakpoint
UPDATE public.restaurant_members rm
SET email = lower(trim(au.email))
FROM auth.users au
WHERE au.id = rm.user_id AND au.email IS NOT NULL;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.populate_restaurant_member_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  SELECT lower(trim(au.email)) INTO NEW.email
  FROM auth.users AS au
  WHERE au.id = NEW.user_id;
  RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER restaurant_members_email_from_auth
BEFORE INSERT OR UPDATE OF user_id ON public.restaurant_members
FOR EACH ROW EXECUTE FUNCTION public.populate_restaurant_member_email();--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.create_staff_member(
  p_restaurant_id uuid,
  p_user_id uuid,
  p_role public.member_role,
  p_branch_ids uuid[] DEFAULT ARRAY[]::uuid[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_member_id uuid;
  v_is_owner boolean;
  v_is_manager boolean;
  v_branch_count integer;
BEGIN
  v_is_owner := public.current_user_has_role(p_restaurant_id, ARRAY['OWNER']::public.member_role[]);
  v_is_manager := public.current_user_has_role(p_restaurant_id, ARRAY['MANAGER']::public.member_role[]);
  IF NOT v_is_owner AND NOT v_is_manager THEN
    RAISE EXCEPTION 'Restaurant manager access required' USING ERRCODE = '42501';
  END IF;
  IF NOT v_is_owner AND p_role <> 'CASHIER' THEN
    RAISE EXCEPTION 'Managers may invite cashiers only' USING ERRCODE = '42501';
  END IF;
  IF p_role = 'CASHIER' THEN
    IF cardinality(coalesce(p_branch_ids, ARRAY[]::uuid[])) = 0 THEN
      RAISE EXCEPTION 'Cashier must have at least one assigned branch' USING ERRCODE = '22023';
    END IF;
    SELECT count(DISTINCT b.id) INTO v_branch_count
    FROM public.branches b
    WHERE b.restaurant_id = p_restaurant_id
      AND b.active
      AND b.id = ANY(p_branch_ids);
    IF v_branch_count <> cardinality(p_branch_ids) THEN
      RAISE EXCEPTION 'One or more assigned branches are invalid' USING ERRCODE = '22023';
    END IF;
  ELSIF cardinality(coalesce(p_branch_ids, ARRAY[]::uuid[])) > 0 THEN
    RAISE EXCEPTION 'Branch assignments are only used for cashiers' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id AND email IS NOT NULL) THEN
    RAISE EXCEPTION 'Invited user is unavailable' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.restaurant_members (restaurant_id, user_id, role, active)
  VALUES (p_restaurant_id, p_user_id, p_role, true)
  RETURNING id INTO v_member_id;

  IF p_role = 'CASHIER' THEN
    INSERT INTO public.member_branches (restaurant_id, member_id, branch_id)
    SELECT p_restaurant_id, v_member_id, assigned.branch_id
    FROM unnest(p_branch_ids) AS assigned(branch_id);
  END IF;
  RETURN v_member_id;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.populate_restaurant_member_email() FROM PUBLIC, anon, authenticated;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.create_staff_member(uuid, uuid, public.member_role, uuid[]) FROM PUBLIC, anon, authenticated;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.create_staff_member(uuid, uuid, public.member_role, uuid[]) TO authenticated;
