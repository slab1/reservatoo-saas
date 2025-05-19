
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { Reservation, ReservationInput } from "./types"; 
export const createReservation = async (reservation: ReservationInput) => {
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
};

export const updateReservation = async (id: string, updates: Partial<ReservationInput>) => {
  try {
    const { data, error } = await supabase
      .from("reservations")
      .update(updates)
      .eq("id", id)
      .select(
        "id, user_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, created_at, updated_at"
      );

    if (error) throw error;
    return data as unknown as Reservation | null;
  } catch (error) {
    return handleApiError(error);
  }
};

export const cancelReservation = async (id: string) => {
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
};

export const deleteReservation = async (id: string) => {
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
};

export const updateReservationStatus = async (id: string, status: string) => {
  try {
    const { data, error } = await supabase
      .from("reservations")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
  } catch (error) {
    console.error("Error updating reservation status:", error); // Changed from passing just the error object
    return handleApiError(error as Error);
  }
};
