CREATE TABLE "claim_request_limits" (
	"fingerprint" text NOT NULL,
	"bucket_start" timestamp with time zone NOT NULL,
	"hit_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "claim_request_limits_pk" PRIMARY KEY("fingerprint","bucket_start"),
	CONSTRAINT "claim_request_limits_hit_count_check" CHECK ("claim_request_limits"."hit_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE public.claim_request_limits ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON public.claim_request_limits FROM PUBLIC, anon, authenticated;--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.check_public_claim_rate_limit(p_client_fingerprint text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_hit_count integer;
BEGIN
  IF p_client_fingerprint !~ '^[a-f0-9]{64}$' THEN
    RAISE EXCEPTION 'Invalid claim request' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.claim_request_limits(fingerprint, bucket_start, hit_count)
  VALUES (p_client_fingerprint, date_trunc('minute', now()), 1)
  ON CONFLICT (fingerprint, bucket_start) DO UPDATE
    SET hit_count = public.claim_request_limits.hit_count + 1
  RETURNING hit_count INTO v_hit_count;
  RETURN v_hit_count <= 10;
END;
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION public.check_public_claim_rate_limit(text) FROM PUBLIC, anon, authenticated;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.check_public_claim_rate_limit(text) TO service_role;
