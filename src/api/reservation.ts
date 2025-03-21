import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Reservation } from "./types";

type ReservationInput = Omit<Reservation, "id" | "createdAt" | "updatedAt">; // Exclude auto-generated fields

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
      return (await handleSupabaseResponse(
        supabase
          .from("reservations")
          .select(
            "id, reservation_date, reservation_time, party_size, status, special_requests, location:restaurant_locations(id, name), table:tables(id, number)"
          )
          .eq("user_id", userId)
          .order("reservation_date", { ascending: false })
      )) as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByLocationId: async (locationId: string) => {
    try {
      return (await handleSupabaseResponse(
        supabase
          .from("reservations")
          .select(
            "id, reservation_date, reservation_time, party_size, status, special_requests, user:profiles(id, name), table:tables(id, number)"
          )
          .eq("restaurant_location_id", locationId)
          .order("reservation_date", { ascending: true })
      )) as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      return (await handleSupabaseResponse(
        supabase
          .from("reservations")
          .select(
            "id, reservation_date, reservation_time, party_size, status, special_requests, user:profiles(id, name), location:restaurant_locations(id, name), table:tables(id, number)"
          )
          .eq("id", id)
          .single()
      )) as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (reservation: ReservationInput) => {
    try {
      return (await handleSupabaseResponse(
        supabase
          .from("reservations")
          .insert(reservation)
          .select("id, reservation_date, reservation_time, party_size, status")
          .single()
      )) as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, updates: Partial<ReservationInput>) => {
    try {
      return (await handleSupabaseResponse(
        supabase
          .from("reservations")
          .update(updates)
          .eq("id", id)
          .select("id, reservation_date, reservation_time, party_size, status")
      )) as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  cancel: async (id: string) => {
    try {
      return (await handleSupabaseResponse(
        supabase
          .from("reservations")
          .update({ status: "cancelled" })
          .eq("id", id)
          .select("id, status")
          .single()
      )) as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const data = await handleSupabaseResponse(
        supabase.from("reservations").delete().eq("id", id).select().single()
      );
      return !!data; // Return `true` if deletion was successful
    } catch (error) {
      return handleApiError(error);
    }
  },
};