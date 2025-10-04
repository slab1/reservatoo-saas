
import { UserRole } from "../types";

export interface UserRoleData {
  id: string;
  customer_id: string;
  role: UserRole;
  restaurant_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRoleResponse {
  id: any;
  role: UserRole;
}

export interface UserWithRoleProfile {
  id: string;
  user_id: string; // Keep for backward compatibility in UI
  customer_id: string; // Actual DB column
  role: UserRole | null;
  restaurant_id?: string | null;
  created_at: string;
  updated_at: string;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  } | null;
}
