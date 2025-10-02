
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { Reservation, ApiErrorResponse } from "../types";
import { errorTracker } from "@/utils/error-tracking";

// Helper function to transform reservation data with proper restaurant details
const transformReservationData = (data: any) => {
  const restaurantLocation = data.restaurant_locations as any;
  return {
    ...data,
    location: restaurantLocation || null,
    restaurant: restaurantLocation?.restaurants || null,
    table: data.tables || null
  };
};

export const getReservationsByUserId = async (userId: string): Promise<Reservation[] | ApiErrorResponse> => {
  try {
    const { data, error} = await supabase
      .from("reservations")
      .select(`
        id, 
        customer_id, 
        restaurant_location_id, 
        table_id, 
        reservation_date, 
        reservation_time, 
        party_size, 
        status, 
        special_requests, 
        created_at, 
        updated_at,
        restaurant_locations!inner(
          id,
          address,
          city,
          state,
          restaurants!inner(
            id,
            name,
            image_url
          )
        ),
        tables(
          id,
          table_number,
          section
        )
      `)
      .eq("customer_id", userId)
      .order("reservation_date", { ascending: false });

    if (error) throw error;
    
    // Transform data to include restaurant details
    const transformedData = data.map(transformReservationData);
    
    return transformedData as Reservation[];
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'get_reservations_by_user_id',
      userId
    });
    return handleApiError(error);
  }
};

export const getReservationsByLocationId = async (locationId: string): Promise<Reservation[] | ApiErrorResponse> => {
  try {
    const { data, error } = await supabase
      .from("reservations")
      .select(`
        id, 
        customer_id, 
        restaurant_location_id, 
        table_id, 
        reservation_date, 
        reservation_time, 
        party_size, 
        status, 
        special_requests, 
        created_at, 
        updated_at,
        restaurant_locations!inner(
          id,
          address,
          city,
          state,
          restaurants!inner(
            id,
            name,
            image_url
          )
        ),
        tables(
          id,
          table_number,
          section
        )
      `)
      .eq("restaurant_location_id", locationId)
      .order("reservation_date", { ascending: true });

    if (error) throw error;
    
    // Transform data to include restaurant details
    const transformedData = data.map(transformReservationData);
    
    return transformedData as Reservation[];
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'get_reservations_by_location_id',
      locationId
    });
    return handleApiError(error);
  }
};

export const getReservationById = async (id: string): Promise<Reservation | ApiErrorResponse> => {
  try {
    const { data, error} = await supabase
      .from("reservations")
      .select(`
        id, 
        customer_id, 
        restaurant_location_id, 
        table_id, 
        reservation_date, 
        reservation_time, 
        party_size, 
        status, 
        special_requests, 
        created_at, 
        updated_at,
        restaurant_locations!inner(
          id,
          address,
          city,
          state,
          restaurants!inner(
            id,
            name,
            image_url
          )
        ),
        tables(
          id,
          table_number,
          section
        )
      `)
      .eq("id", id)
      .single();

    if (error) throw error;
    
    // Transform to include restaurant details
    const transformedData = transformReservationData(data);
    
    return transformedData as Reservation;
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
        id,
        customer_id,
        restaurant_location_id,
        table_id,
        reservation_date,
        reservation_time,
        party_size,
        status,
        special_requests,
        created_at,
        updated_at,
        profiles:customer_id (
          first_name,
          last_name,
          email
        ),
        restaurant_locations:restaurant_location_id!inner (
          id,
          address,
          city,
          state,
          restaurants!inner (
            id,
            name,
            image_url,
            description
          )
        ),
        tables:table_id (*)
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Transform the data to match the Reservation type
    const formattedData = data.map((item) => {
      return {
        ...item,
        user: item.profiles || null,
        restaurant: (item.restaurant_locations as any)?.restaurants || null,
        location: item.restaurant_locations || null,
        table: item.tables || null,
      };
    });

    return formattedData as unknown as Reservation[];
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'get_all_reservations_queries'
    });
    return handleApiError(error);
  }
};
