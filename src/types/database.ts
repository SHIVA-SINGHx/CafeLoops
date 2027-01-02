type DbTable<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      restaurants: DbTable<{ id: string; name: string; business_type: string; contact_email: string | null; contact_phone: string | null; logo_url: string | null; created_by: string; created_at: string; updated_at: string }>;
      restaurant_members: DbTable<{ id: string; restaurant_id: string; user_id: string; email: string | null; role: "OWNER" | "MANAGER" | "CASHIER"; active: boolean; created_at: string }>;
      branches: DbTable<{ id: string; restaurant_id: string; name: string; address_line_1: string; address_line_2: string | null; city: string; state: string; postal_code: string; timezone: string; contact_phone: string | null; active: boolean; created_at: string }>;
      dining_tables: DbTable<{ id: string; restaurant_id: string; branch_id: string; label: string; active: boolean; created_at: string }>;
      member_branches: DbTable<{ restaurant_id: string; member_id: string; branch_id: string; created_at: string }>;
      qr_codes: DbTable<{ id: string; restaurant_id: string; branch_id: string; table_id: string; public_slug: string; active: boolean; created_at: string }>;
      campaigns: DbTable<{ id: string; restaurant_id: string; name: string; status: "DRAFT" | "SCHEDULED" | "ACTIVE" | "PAUSED" | "ENDED"; starts_at: string | null; ends_at: string | null; quota: number | null; issued_count: number; per_customer_limit: number; created_at: string }>;
      reward_rules: DbTable<{ id: string; restaurant_id: string; campaign_id: string; reward_type: "PERCENTAGE" | "FIXED" | "FREE_ITEM" | "CUSTOM"; label: string; value: number | null; probability_bps: number; minimum_bill_paise: number | null; maximum_discount_paise: number | null; active: boolean }>;
      customers: DbTable<{ id: string; restaurant_id: string; name: string; phone_normalized: string; date_of_birth: string | null; created_at: string; updated_at: string }>;
      marketing_consents: DbTable<{ id: string; restaurant_id: string; customer_id: string; purpose: string; status: string; source: string; captured_at: string }>;
      coupons: DbTable<{ id: string; restaurant_id: string; customer_id: string; campaign_id: string; reward_rule_id: string; code: string; status: "GENERATED" | "ACTIVE" | "REDEEMED" | "EXPIRED" | "CANCELLED" | "REVOKED"; reward_snapshot: Record<string, unknown>; expires_at: string | null; created_at: string }>;
      reward_claims: DbTable<{ id: string; restaurant_id: string; branch_id: string; table_id: string; customer_id: string; campaign_id: string; reward_rule_id: string | null; coupon_id: string | null; idempotency_key: string; outcome_type: "PERCENTAGE" | "FIXED" | "FREE_ITEM" | "CUSTOM" | null; outcome_label: string; outcome_value: number | null; minimum_bill_paise: number | null; maximum_discount_paise: number | null; created_at: string }>;
      claim_rate_limits: DbTable<{ fingerprint: string; bucket_start: string; hit_count: number }>;
      claim_request_limits: DbTable<{ fingerprint: string; bucket_start: string; hit_count: number }>;
      bills: DbTable<{ id: string; restaurant_id: string; branch_id: string; customer_id: string; coupon_id: string; cashier_user_id: string; idempotency_key: string; bill_total_paise: number; discount_paise: number; net_paise: number; created_at: string }>;
      redemptions: DbTable<{ id: string; restaurant_id: string; branch_id: string; coupon_id: string; bill_id: string; cashier_user_id: string; redeemed_at: string }>;
      visits: DbTable<{ id: string; restaurant_id: string; branch_id: string; customer_id: string; bill_id: string; verified_at: string }>;
      loyalty_programs: DbTable<{ id: string; restaurant_id: string; active: boolean; earn_spend_paise: number; earn_points: number; welcome_points: number; redemption_threshold: number; paise_per_point: number; created_at: string }>;
      loyalty_accounts: DbTable<{ id: string; restaurant_id: string; customer_id: string; balance: number; updated_at: string }>;
      loyalty_transactions: DbTable<{ id: string; restaurant_id: string; account_id: string; customer_id: string; bill_id: string | null; type: "EARN" | "REDEEM" | "BONUS" | "REFUND" | "ADJUSTMENT" | "EXPIRY"; points: number; balance_after: number; idempotency_key: string; reason: string | null; created_by: string | null; created_at: string }>;
    };
    Views: Record<string, never>;
    Functions: {
      create_restaurant_with_branch: {
        Args: { p_restaurant_name: string; p_business_type: string; p_contact_phone: string | null; p_branch_name: string; p_address_line_1: string; p_address_line_2: string | null; p_city: string; p_state: string; p_postal_code: string; p_timezone: string };
        Returns: string;
      };
      current_user_has_role: { Args: { p_restaurant_id: string; p_roles: Database["public"]["Enums"]["member_role"][] }; Returns: boolean };
      current_user_has_branch: { Args: { p_restaurant_id: string; p_branch_id: string }; Returns: boolean };
      create_staff_member: { Args: { p_restaurant_id: string; p_user_id: string; p_role: Database["public"]["Enums"]["member_role"]; p_branch_ids: string[] }; Returns: string };
      create_table_qr: { Args: { p_restaurant_id: string; p_table_id: string; p_public_slug: string }; Returns: string };
      resolve_public_qr: { Args: { p_slug: string }; Returns: { restaurant_name: string; branch_name: string; table_label: string }[] };
      claim_public_reward: { Args: { p_slug: string; p_name: string; p_phone_normalized: string; p_date_of_birth: string | null; p_marketing_opt_in: boolean; p_idempotency_key: string; p_client_fingerprint: string }; Returns: { restaurant_name: string; campaign_name: string; reward_type: "PERCENTAGE" | "FIXED" | "FREE_ITEM" | "CUSTOM" | null; reward_label: string; reward_value: number | null; minimum_bill_paise: number | null; maximum_discount_paise: number | null; coupon_code: string | null }[] };
      create_reward_campaign: { Args: { p_restaurant_id: string; p_name: string; p_starts_at: string | null; p_ends_at: string | null; p_quota: number | null; p_per_customer_limit: number; p_reward_rules: Json }; Returns: string };
      check_public_claim_rate_limit: { Args: { p_client_fingerprint: string }; Returns: boolean };
      configure_loyalty_program: { Args: { p_restaurant_id: string; p_earn_spend_paise: number; p_earn_points: number; p_welcome_points: number; p_redemption_threshold: number; p_paise_per_point: number }; Returns: string };
      quote_coupon: { Args: { p_code: string; p_branch_id: string; p_bill_total_paise: number }; Returns: { restaurant_id: string; branch_id: string; coupon_id: string; customer_id: string; customer_name: string; reward_label: string; bill_total_paise: number; discount_paise: number; net_paise: number; minimum_bill_paise: number | null; expires_at: string | null }[] };
      redeem_coupon: { Args: { p_code: string; p_branch_id: string; p_bill_total_paise: number; p_idempotency_key: string }; Returns: { bill_id: string; bill_total_paise: number; discount_paise: number; net_paise: number; reward_label: string; loyalty_earned: number; loyalty_balance: number }[] };
      redeem_loyalty_points: { Args: { p_restaurant_id: string; p_branch_id: string; p_customer_phone: string; p_points: number; p_idempotency_key: string; p_reason?: string | null }; Returns: { transaction_id: string; customer_id: string; customer_name: string; points_redeemed: number; discount_paise: number; balance_after: number }[] };
      adjust_loyalty_points: { Args: { p_restaurant_id: string; p_customer_id: string; p_type: Database["public"]["Enums"]["loyalty_transaction_type"]; p_points: number; p_direction: string; p_reason: string; p_idempotency_key: string }; Returns: { transaction_id: string; balance_after: number }[] };
    };
    Enums: { member_role: "OWNER" | "MANAGER" | "CASHIER"; campaign_status: "DRAFT" | "SCHEDULED" | "ACTIVE" | "PAUSED" | "ENDED"; reward_type: "PERCENTAGE" | "FIXED" | "FREE_ITEM" | "CUSTOM"; coupon_status: "GENERATED" | "ACTIVE" | "REDEEMED" | "EXPIRED" | "CANCELLED" | "REVOKED"; loyalty_transaction_type: "EARN" | "REDEEM" | "BONUS" | "REFUND" | "ADJUSTMENT" | "EXPIRY" };
    CompositeTypes: Record<string, never>;
  };
};
