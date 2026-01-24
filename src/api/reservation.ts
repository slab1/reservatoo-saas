
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Reservation, ReservationInput } from "./types";
import { RealtimePostgresUpdatePayload } from "@supabase/supabase-js";
import { errorTracker } from "@/utils/error-tracking";

export const reservationApi = {
  getByUserId: async (userId: string) => {
    try {
      // Use actual columns: user_id (not customer_id), guest_count (not party_size)
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          *,
          restaurant:restaurant_id (
            id,
            name,
            image_url
          )
        `)
        .eq("customer_id", userId)
        .order("reservation_date", { ascending: false });

      if (error) throw error;
      
      return (data || []) as unknown as Reservation[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  getByRestaurantId: async (restaurantId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          *,
          restaurant:restaurant_id (
            id,
            name,
            image_url
          )
        `)
        .eq("restaurant_id", restaurantId)
        .order("reservation_date", { ascending: true });

      if (error) throw error;
      
      return (data || []) as unknown as Reservation[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          *,
          restaurant:restaurant_id (
            id,
            name,
            image_url
          ),
          table:table_id (
            id,
            table_number,
            capacity,
            section
          ),
          combination:combination_id (
            id,
            name,
            max_party_size,
            table_ids
          )
        `)
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      
      if (!data) {
        return null;
      }
      
      return data as unknown as Reservation;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_reservation_by_id',
        reservationId: id
      });
      handleApiError(error);
      return null;
    }
  },

  create: async (reservation: ReservationInput) => {
    try {
      // Validate required fields
      if (!reservation.customer_id || !reservation.restaurant_id) {
        throw new Error("Missing required fields for reservation");
      }
      
      const { data, error } = await supabase
        .from("reservations")
        .insert({
          customer_id: reservation.customer_id,
          restaurant_id: reservation.restaurant_id,
          restaurant_location_id: reservation.restaurant_location_id,
          table_id: reservation.table_id,
          combination_id: reservation.combination_id,
          reservation_date: reservation.reservation_date,
          reservation_time: reservation.reservation_time,
          guest_count: reservation.guest_count,
          special_requests: reservation.special_requests,
          status: reservation.status || 'pending',
          contact_info: reservation.contact_info,
          estimated_duration: reservation.estimated_duration
        })
        .select()
        .single();

      if (error) {
        errorTracker.captureError(error, 'error', {
          context: 'create_reservation',
          reservation
        });
        throw error;
      }
      
      return data as unknown as Reservation;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'create_reservation_catch',
        reservation
      });
      handleApiError(error);
      return null;
    }
  },

  update: async (id: string, updates: Partial<ReservationInput>) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update({
          ...updates,
          guest_count: updates.guest_count,
        })
        .eq("id", id)
        .select();

      if (error) throw error;
      return (data || []) as unknown as Reservation[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  cancel: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update({ status: "cancelled" })
        .eq("id", id)
        .select("id, status, updated_at")
        .single();

      if (error) throw error;
      return data as Reservation;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  delete: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .delete()
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return !!data;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          *,
          restaurant:restaurant_id (
            id,
            name,
            image_url,
            description
          ),
          table:table_id (*)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data || []) as unknown as Reservation[];
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_all_reservations'
      });
      return [];
    }
  },

  updateStatus: async (id: string, status: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'update_reservation_status',
        reservationId: id,
        status
      });
      throw error;
    }
  },

  // New method to subscribe to reservation status changes
  subscribeToStatusChanges: (
    callback: (payload: RealtimePostgresUpdatePayload<Reservation>) => void
  ) => {
    const channel = supabase
      .channel("reservation_status_changes")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "reservations",
          filter: "status=eq.confirmed",
        },
        callback
      )
      .subscribe();

    return channel;
  },
};
