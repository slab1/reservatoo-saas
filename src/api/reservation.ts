import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Reservation } from "./types";

type ReservationInput = Omit<Reservation, "id" | "created_at" | "updated_at">;

const handleSupabaseResponse = async <T>(
  promise: Promise<{ data: T | null; error: unknown }>
): Promise<T> => {
  const { data, error } = await promise;
  if (error) throw new Error(`Supabase error: ${JSON.stringify(error)}`);
  if (!data) throw new Error("No data returned");
  return data;
};

export const reservationApi = {
  getByUserId: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(
          "id, user_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, special_requests, created_at, updated_at"
        )
        .eq("user_id", userId)
        .order("reservation_date", { ascending: false });

      if (error) throw error;
      return data as unknown as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByLocationId: async (locationId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(
          "id, user_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, special_requests, created_at, updated_at"
        )
        .eq("restaurant_location_id", locationId)
        .order("reservation_date", { ascending: true });

      if (error) throw error;
      return data as unknown as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select(
          "id, user_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, special_requests, created_at, updated_at"
        )
        .eq("id", id)
        .single();

      if (error) throw error;
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (reservation: ReservationInput) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .insert(reservation)
        .select(
          "id, user_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, created_at, updated_at"
        )
        .single();

      if (error) throw error;
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, updates: Partial<ReservationInput>) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update(updates)
        .eq("id", id)
        .select(
          "id, user_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, created_at, updated_at"
        );

      if (error) throw error;
      return data as unknown as Reservation[];
    } catch (error) {
      return handleApiError(error);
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
      return handleApiError(error);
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
      return !!data; // Return `true` if deletion was successful
    } catch (error) {
      return handleApiError(error);
    }
  },
};
