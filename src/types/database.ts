type DbTable<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      restaurants: DbTable<{ id: string; name: string; business_type: string; contact_email: string | null; contact_phone: string | null; logo_url: string | null; created_by: string; created_at: string; updated_at: string }>;
      restaurant_members: DbTable<{ id: string; restaurant_id: string; user_id: string; email: string | null; role: "OWNER" | "MANAGER" | "CASHIER"; active: boolean; created_at: string }>;
      branches: DbTable<{ id: string; restaurant_id: string; name: string; address_line_1: string; address_line_2: string | null; city: string; state: string; postal_code: string; timezone: string; contact_phone: string | null; active: boolean; created_at: string }>;
      dining_tables: DbTable<{ id: string; restaurant_id: string; branch_id: string; label: string; active: boolean; created_at: string }>;
      member_branches: DbTable<{ restaurant_id: string; member_id: string; branch_id: string; created_at: string }>;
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
    };
    Enums: { member_role: "OWNER" | "MANAGER" | "CASHIER" };
    CompositeTypes: Record<string, never>;
  };
};
