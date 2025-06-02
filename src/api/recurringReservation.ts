import { supabase } from "../integrations/supabase/client";
import { handleApiError } from "./utils";

export interface RecurringReservation {
  id: string;
  name: string;
  email: string;
  phone: string;
  partySize: number;
  dayOfWeek: string;
  time: string;
  tableId?: string;
  notes?: string;
  startDate: Date | string;
  endDate?: Date | string;
  restaurantId: string;
  userId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RecurringReservationInput {
  name: string;
  email: string;
  phone: string;
  partySize: number;
  dayOfWeek: string;
  time: string;
  tableId?: string;
  notes?: string;
  startDate: Date | string;
  endDate?: Date | string;
  restaurantId: string;
  userId: string;
}

export const recurringReservationApi = {
  getByRestaurantId: async (restaurantId: string): Promise<RecurringReservation[] | ReturnType<typeof handleApiError>> => {
    try {
      const { data, error } = await supabase
        .from("recurring_reservations")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching recurring reservations:", error);
        return handleApiError(error);
      }

      // Format dates for frontend use
      return data.map(reservation => ({
        ...reservation,
        id: reservation.id,
        name: reservation.name,
        email: reservation.email,
        phone: reservation.phone,
        partySize: reservation.party_size,
        dayOfWeek: reservation.day_of_week,
        time: reservation.time,
        tableId: reservation.table_id,
        notes: reservation.notes,
        startDate: reservation.start_date,
        endDate: reservation.end_date,
        restaurantId: reservation.restaurant_id,
        userId: reservation.user_id,
        createdAt: reservation.created_at,
        updatedAt: reservation.updated_at
      }));
    } catch (error) {
      console.error("Error in getByRestaurantId:", error);
      return handleApiError(error);
    }
  },

  create: async (reservation: RecurringReservationInput): Promise<RecurringReservation | ReturnType<typeof handleApiError>> => {
    try {
      const { data, error } = await supabase
        .from("recurring_reservations")
        .insert([{
          name: reservation.name,
          email: reservation.email,
          phone: reservation.phone,
          party_size: reservation.partySize,
          day_of_week: reservation.dayOfWeek,
          time: reservation.time,
          table_id: reservation.tableId,
          notes: reservation.notes,
          start_date: reservation.startDate,
          end_date: reservation.endDate,
          restaurant_id: reservation.restaurantId,
          user_id: reservation.userId
        }])
        .select()
        .single();

      if (error) {
        console.error("Error creating recurring reservation:", error);
        return handleApiError(error);
      }

      // Format the response for frontend
      return {
        ...data,
        id: data.id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        partySize: data.party_size,
        dayOfWeek: data.day_of_week,
        time: data.time,
        tableId: data.table_id,
        notes: data.notes,
        startDate: data.start_date,
        endDate: data.end_date,
        restaurantId: data.restaurant_id,
        userId: data.user_id,
        createdAt: data.created_at,
        updatedAt: data.updated_at
      } as RecurringReservation;
    } catch (error) {
      console.error("Error in create:", error);
      return handleApiError(error);
    }
  },

  update: async (id: string, updates: Partial<RecurringReservationInput>): Promise<RecurringReservation | ReturnType<typeof handleApiError>> => {
    try {
      // Format data for database
      const dbUpdates: any = {};
      if (updates.name) dbUpdates.name = updates.name;
      if (updates.email) dbUpdates.email = updates.email;
      if (updates.phone) dbUpdates.phone = updates.phone;
      if (updates.partySize) dbUpdates.party_size = updates.partySize;
      if (updates.dayOfWeek) dbUpdates.day_of_week = updates.dayOfWeek;
      if (updates.time) dbUpdates.time = updates.time;
      if ('tableId' in updates) dbUpdates.table_id = updates.tableId;
      if ('notes' in updates) dbUpdates.notes = updates.notes;
      if (updates.startDate) dbUpdates.start_date = updates.startDate;
      if ('endDate' in updates) dbUpdates.end_date = updates.endDate;

      const { data, error } = await supabase
        .from("recurring_reservations")
        .update(dbUpdates)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        console.error("Error updating recurring reservation:", error);
        return handleApiError(error);
      }

      // Format response for frontend
      return {
        ...data,
        id: data.id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        partySize: data.party_size,
        dayOfWeek: data.day_of_week,
        time: data.time,
        tableId: data.table_id,
        notes: data.notes,
        startDate: data.start_date,
        endDate: data.end_date,
        restaurantId: data.restaurant_id,
        userId: data.user_id,
        createdAt: data.created_at,
        updatedAt: data.updated_at
      } as RecurringReservation;
    } catch (error) {
      console.error("Error in update:", error);
      return handleApiError(error);
    }
  },

  delete: async (id: string): Promise<{
    success: boolean
} | ReturnType<typeof handleApiError>> => {
    try {
      const { error } = await supabase
        .from("recurring_reservations")
        .delete()
        .eq("id", id);

      if (error) {
        console.error("Error deleting recurring reservation:", error);
        return handleApiError(error);
      }

      return { success: true };
    } catch (error) {
      console.error("Error in delete:", error);
      return handleApiError(error);
    }
  },

  generateUpcomingReservations: async (recurringId: string, weeksAhead = 4): Promise<{
    success: boolean; message: string
} | ReturnType<typeof handleApiError>> => {
    try {
      const { data: recurring, error } = await supabase
        .from("recurring_reservations")
        .select("*")
        .eq("id", recurringId)
        .single();

      if (error) {
        console.error("Error fetching recurring reservation:", error);
        return handleApiError(error);
      }

      // This function would be implemented as an edge function in a production environment
      // Here we'll simulate the basic functionality
      const today = new Date();
      const endDate = new Date();
      endDate.setDate(today.getDate() + (weeksAhead * 7));

      // Mock response
      return {
        success: true,
        message: `Generated upcoming reservations until ${endDate.toLocaleDateString()}`
      };
    } catch (error) {
      console.error("Error in generateUpcomingReservations:", error);
      return handleApiError(error);
    }
  }
};

// Add to the API index
export * from "./recurringReservation";
