
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { UserRole } from "./types";

export const roleApi = {
  getRoleStats: async (): Promise<Record<UserRole, number>> => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role");

      if (error) throw error;

      // Fix: Include restaurant_owner in the initial stats
      const stats: Record<UserRole, number> = {
        user: 0,
        staff: 0,
        manager: 0,
        admin: 0,
        superadmin: 0,
        restaurant_owner: 0, // Fix: Add missing restaurant_owner
      };

      data?.forEach((item) => {
        if (item.role in stats) {
          stats[item.role as UserRole]++;
        }
      });

      return stats;
    } catch (error) {
      handleApiError(error);
      return {
        user: 0,
        staff: 0,
        manager: 0,
        admin: 0,
        superadmin: 0,
        restaurant_owner: 0, // Fix: Add missing restaurant_owner
      };
    }
  },
};
