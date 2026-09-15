import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { RestaurantSettings } from "./types";

// Ground truth (supabase/migrations/20260101000000_initial_schema.sql 4278-4291):
// public.restaurant_settings is WIDE (booking_window_days,
// min_advance_booking_hours, max_party_size, default_seating_duration,
// auto_confirm_limit, require_deposit, deposit_amount, cancellation_policy)
// with UNIQUE(restaurant_id). It has NO auto_confirm_bookings column — that
// lives on public.restaurants. src/integrations/supabase/types.ts still
// describes restaurant_settings as EAV (setting_key/setting_value) and is
// STALE; do not trust it. All queries below use `as never` casts to bypass it.

// Settings payload for the wide restaurant_settings table (excludes
// restaurants.auto_confirm_bookings by design).
export type RestaurantSettingsRow = Omit<RestaurantSettings, "auto_confirm_bookings">;

function stripAutoConfirm<T extends Record<string, unknown>>(updates: T): Omit<T, "auto_confirm_bookings"> {
  const { auto_confirm_bookings: _dropped, ...rest } = updates as T & { auto_confirm_bookings?: unknown };
  return rest;
}

export const restaurantSettingsApi = {
  /**
   * Fetch settings for a restaurant
   */
  getSettings: async (restaurant_id: string): Promise<RestaurantSettings | null> => {
    try {
      const { data, error } = await (supabase as never as {
        from: (t: string) => {
          select: (c: string) => {
            eq: (col: string, v: string) => {
              single: () => Promise<{ data: unknown; error: Error | null }>;
            };
          };
        };
      }).from("restaurant_settings").select("*").eq("restaurant_id", restaurant_id).single();
      if (error) throw error;
      return data as unknown as RestaurantSettings;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  /**
   * Update settings for a restaurant.
   * Never writes auto_confirm_bookings here (not a column on this table —
   * update restaurants.auto_confirm_bookings separately).
   */
  updateSettings: async (restaurant_id: string, updates: Partial<RestaurantSettings>): Promise<RestaurantSettings | null> => {
    try {
      const safeUpdates = stripAutoConfirm(updates as Record<string, unknown>);
      const { data, error } = await (supabase as never as {
        from: (t: string) => {
          update: (p: unknown) => {
            eq: (col: string, v: string) => {
              select: () => {
                single: () => Promise<{ data: unknown; error: Error | null }>;
              };
            };
          };
        };
      }).from("restaurant_settings").update(safeUpdates as never).eq("restaurant_id", restaurant_id).select().single();
      if (error) throw error;
      return data as unknown as RestaurantSettings;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },
};
