
import { supabase } from "@/integrations/supabase/client";
import { ReservationUpdateCallback } from "./types";

export interface ReservationSubscriptionFilters {
  restaurantId?: string;
  userId?: string;
  status?: string;
}

export const subscribeToReservationStatusChanges = (
  callback: ReservationUpdateCallback,
  filters?: ReservationSubscriptionFilters
) => {
  const restaurantId = filters?.restaurantId;
  const userId = filters?.userId;
  const status = filters?.status;

  // Scoped channel name avoids cross-restaurant noise.
  const channelName = `reservation_status_changes_${restaurantId ?? "all"}_${userId ?? "all"}`;
  const builder = supabase.channel(channelName);

  // Supabase postgres_changes supports a single column filter per .on().
  // Prefer restaurant/user scoping; fall back to legacy status filter for backward compat.
  const primaryFilter = restaurantId
    ? `restaurant_id=eq.${restaurantId}`
    : userId
      ? `user_id=eq.${userId}`
      : `status=eq.${status ?? "confirmed"}`;

  // Client-side guard for the second dimension (and status) when both are supplied.
  const scopedCallback: ReservationUpdateCallback = (payload) => {
    const row = (payload.new ?? {}) as Record<string, unknown>;
    if (restaurantId && row.restaurant_id !== undefined && row.restaurant_id !== restaurantId) return;
    if (userId && row.user_id !== undefined && row.user_id !== userId) return;
    if (status && row.status !== undefined && row.status !== status) return;
    callback(payload);
  };

  const channel = builder
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "reservations",
        filter: primaryFilter,
      },
      scopedCallback as never
    )
    .subscribe();

  return channel;
};
