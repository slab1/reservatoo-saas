
import { supabase } from "../integrations/supabase/client";
import { handleApiError } from "./utils";

export interface ChefBooking {
  id: string;
  chef_id: string;
  user_id: string;
  booking_date: string;
  booking_time: string;
  duration: number;
  guest_count: number;
  location: string;
  special_requests?: string;
  menu_description?: string;
  total_amount: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  payment_status: 'pending' | 'paid' | 'refunded';
  created_at: string;
  updated_at: string;
  chef_name?: string;
  specialty?: string;
  image?: string;
  hourly_rate?: number;
}

export interface ChefBookingInput {
  chef_id: string;
  booking_date: string;
  booking_time: string;
  duration: number;
  guest_count: number;
  location: string;
  special_requests?: string;
  menu_description?: string;
}

export const chefBookingApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("chef_bookings_with_details")
        .select("*")
        .order("booking_date", { ascending: false });

      if (error) {
        console.error("Error fetching chef bookings:", error);
        return handleApiError(error);
      }

      return data as ChefBooking[];
    } catch (error) {
      console.error("Caught error in getAll chef bookings:", error);
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("chef_bookings_with_details")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        console.error("Error fetching chef booking by id:", error);
        return handleApiError(error);
      }

      return data as ChefBooking;
    } catch (error) {
      console.error("Caught error in getById chef booking:", error);
      return handleApiError(error);
    }
  },

  getByUserId: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("chef_bookings_with_details")
        .select("*")
        .eq("user_id", userId)
        .order("booking_date", { ascending: false });

      if (error) {
        console.error("Error fetching chef bookings by user id:", error);
        return handleApiError(error);
      }

      return data as ChefBooking[];
    } catch (error) {
      console.error("Caught error in getByUserId chef bookings:", error);
      return handleApiError(error);
    }
  },

  create: async (bookingData: ChefBookingInput) => {
    try {
      // Calculate total amount based on hourly rate and duration
      const { data: chef, error: chefError } = await supabase
        .from("chefs")
        .select("hourly_rate")
        .eq("id", bookingData.chef_id)
        .single();

      if (chefError) {
        console.error("Error fetching chef data:", chefError);
        return handleApiError(chefError);
      }

      const hourlyRate = chef?.hourly_rate || 0;
      const totalAmount = hourlyRate * bookingData.duration;

      const { data, error } = await supabase
        .from("chef_bookings")
        .insert([{ 
          ...bookingData, 
          total_amount: totalAmount,
          user_id: (await supabase.auth.getUser()).data.user?.id,
          status: "pending",
          payment_status: "pending"
        }])
        .select();

      if (error) {
        console.error("Error creating chef booking:", error);
        return handleApiError(error);
      }

      return data ? data[0] : null;
    } catch (error) {
      console.error("Caught error in create chef booking:", error);
      return handleApiError(error);
    }
  },

  update: async (id: string, bookingData: Partial<ChefBookingInput>) => {
    try {
      // If duration is updated, recalculate total amount
      if (bookingData.duration) {
        const { data: booking, error: bookingError } = await supabase
          .from("chef_bookings_with_details")
          .select("hourly_rate")
          .eq("id", id)
          .single();

        if (bookingError) {
          console.error("Error fetching booking data:", bookingError);
          return handleApiError(bookingError);
        }

        const hourlyRate = booking?.hourly_rate || 0;
        bookingData.duration = bookingData.duration || 0;
        const totalAmount = hourlyRate * bookingData.duration;

        // Add total_amount to update data
        bookingData = { ...bookingData, total_amount: totalAmount };
      }

      const { data, error } = await supabase
        .from("chef_bookings")
        .update(bookingData)
        .eq("id", id)
        .select();

      if (error) {
        console.error("Error updating chef booking:", error);
        return handleApiError(error);
      }

      return data ? data[0] : null;
    } catch (error) {
      console.error("Caught error in update chef booking:", error);
      return handleApiError(error);
    }
  },

  updateStatus: async (id: string, status: string) => {
    try {
      const { data, error } = await supabase
        .from("chef_bookings")
        .update({ status })
        .eq("id", id)
        .select();

      if (error) {
        console.error("Error updating chef booking status:", error);
        return handleApiError(error);
      }

      return data ? data[0] : null;
    } catch (error) {
      console.error("Caught error in updateStatus chef booking:", error);
      return handleApiError(error);
    }
  },

  updatePaymentStatus: async (id: string, payment_status: string) => {
    try {
      const { data, error } = await supabase
        .from("chef_bookings")
        .update({ payment_status })
        .eq("id", id)
        .select();

      if (error) {
        console.error("Error updating chef booking payment status:", error);
        return handleApiError(error);
      }

      return data ? data[0] : null;
    } catch (error) {
      console.error("Caught error in updatePaymentStatus chef booking:", error);
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("chef_bookings")
        .delete()
        .eq("id", id);

      if (error) {
        console.error("Error deleting chef booking:", error);
        return handleApiError(error);
      }

      return { success: true };
    } catch (error) {
      console.error("Caught error in delete chef booking:", error);
      return handleApiError(error);
    }
  }
};
