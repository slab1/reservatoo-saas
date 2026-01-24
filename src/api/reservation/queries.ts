
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { Reservation, ApiErrorResponse } from "../types";
import { errorTracker } from "@/utils/error-tracking";

export const getReservationsByUserId = async (userId: string): Promise<Reservation[] | ApiErrorResponse> => {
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
        location:restaurant_location_id (
          id,
          location_name,
          address,
          city,
          state,
          zip_code,
          phone_number
        ),
        table:table_id (
          id,
          table_number,
          section
        )
      `)
      .eq("customer_id", userId)
      .order("reservation_date", { ascending: false });

    if (error) throw error;
    
    return (data || []) as unknown as Reservation[];
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'get_reservations_by_user_id',
      userId
    });
    return handleApiError(error);
  }
};

export const getReservationsByRestaurantId = async (restaurantId: string): Promise<Reservation[] | ApiErrorResponse> => {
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
          section
        )
      `)
      .eq("restaurant_id", restaurantId)
      .order("reservation_date", { ascending: true });

    if (error) throw error;
    
    return (data || []) as unknown as Reservation[];
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'get_reservations_by_restaurant_id',
      restaurantId
    });
    return handleApiError(error);
  }
};

export const getReservationById = async (id: string): Promise<Reservation | ApiErrorResponse> => {
  try {
    const { data, error } = await supabase
      .from("reservations")
      .select(`
        *,
        user:customer_id (
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        restaurant:restaurant_id (
          id,
          name,
          image_url,
          description
        ),
        location:restaurant_location_id (
          id,
          location_name,
          address,
          city,
          state,
          zip_code,
          phone_number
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
    
    return data as unknown as Reservation;
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'get_reservation_by_id_queries',
      reservationId: id
    });
    return handleApiError(error);
  }
};

export const getAllReservations = async (): Promise<Reservation[] | ApiErrorResponse> => {
  try {
    const { data, error } = await supabase
      .from("reservations")
      .select(`
        *,
        user:customer_id (
          id,
          first_name,
          last_name,
          email,
          phone
        ),
        restaurant:restaurant_id (
          id,
          name,
          image_url,
          description
        ),
        location:restaurant_location_id (
          id,
          location_name,
          address,
          city,
          state,
          zip_code
        ),
        table:table_id (*)
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return (data || []) as unknown as Reservation[];
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'get_all_reservations_queries'
    });
    return handleApiError(error);
  }
};
