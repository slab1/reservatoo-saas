
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { Reservation, ReservationInput, ApiErrorResponse } from "../types";
import { errorTracker } from "@/utils/error-tracking";

export const createReservation = async (reservation: ReservationInput): Promise<Reservation | ApiErrorResponse | null> => {
  try {
    const { data, error } = await supabase
      .from("reservations")
      .insert(reservation)
      .select(
        "id, customer_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, created_at, updated_at"
      )
      .single();

    if (error) throw error;
    return data as Reservation;
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'create_reservation_mutations',
      reservation
    });
    return handleApiError(error);
  }
};

export const updateReservation = async (id: string, updates: Partial<ReservationInput>): Promise<Reservation | ApiErrorResponse | null> => {
  try {
    const { data, error } = await supabase
      .from("reservations")
      .update(updates)
      .eq("id", id)
      .select(
        "id, customer_id, restaurant_location_id, table_id, reservation_date, reservation_time, party_size, status, created_at, updated_at"
      )
      .single();

    if (error) throw error;
    return data as Reservation | null;
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'update_reservation_mutations',
      reservationId: id
    });
    return handleApiError(error);
  }
};

export const cancelReservation = async (id: string): Promise<Reservation | ApiErrorResponse | null> => {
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
    errorTracker.captureError(error as Error, 'error', {
      context: 'cancel_reservation',
      reservationId: id
    });
    return handleApiError(error);
  }
};

export const deleteReservation = async (id: string): Promise<boolean | ApiErrorResponse> => {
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
    errorTracker.captureError(error as Error, 'error', {
      context: 'delete_reservation',
      reservationId: id
    });
    return handleApiError(error);
  }
};

export const updateReservationStatus = async (id: string, status: string): Promise<Reservation | ApiErrorResponse | null> => {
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
      context: 'update_reservation_status_mutations',
      reservationId: id,
      status
    });
    return handleApiError(error);
  }
};
