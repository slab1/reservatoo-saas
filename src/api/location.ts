
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { RestaurantLocation } from "./types";

// Helper function to get restaurant contact info for authorized users
export const getRestaurantContactInfo = async (locationId: string) => {
  try {
    const { data, error } = await supabase
      .rpc("get_restaurant_contact_info", { location_id: locationId });

    if (error) throw error;
    return data?.[0] || null;
  } catch (error) {
    console.error("Error fetching contact info:", error);
    return null;
  }
};

export const locationApi = {
  // SECURITY NOTE: Public-facing methods now use secure functions that exclude 
  // contact information (email/phone) to prevent spam and harassment.
  // Contact info is only accessible to authorized users (staff, admins, restaurant owners).
  
  getAll: async (
    page = 1,
    limit = 10,
    filters = {},
    sortBy = "created_at",
    order = "asc"
  ) => {
    try {
      // For public access, use the secure function that excludes contact info
      const { data: locations, error } = await supabase
        .rpc("get_public_restaurant_locations");

      if (error) throw error;

      // Apply client-side filtering and sorting since we're using an RPC
      let filtered = locations || [];
      
      // Apply sorting
      filtered.sort((a, b) => {
        const aVal = a[sortBy];
        const bVal = b[sortBy];
        if (order === "asc") {
          return aVal > bVal ? 1 : -1;
        } else {
          return aVal < bVal ? 1 : -1;
        }
      });

      // Apply pagination
      const start = (page - 1) * limit;
      const end = start + limit;
      filtered = filtered.slice(start, end);

      return filtered as unknown as RestaurantLocation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByRestaurant: async (restaurant_id: string) => {
    try {
      // Get public location data first
      const { data: publicLocations, error } = await supabase
        .rpc("get_public_restaurant_locations");

      if (error) throw error;

      // Filter by restaurant_id
      const filteredLocations = (publicLocations || []).filter(
        location => location.restaurant_id === restaurant_id
      );

      return filteredLocations as unknown as RestaurantLocation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      // Use the secure function that conditionally returns contact info
      const { data, error } = await supabase
        .rpc("get_restaurant_location_details", { location_id: id });

      if (error) throw error;
      
      const location = data?.[0];
      if (!location) {
        throw new Error("Location not found");
      }

      return location as unknown as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (locationData: Partial<RestaurantLocation>) => {
    try {
      const validLocationData = {
        address: locationData.address ?? "",
        city: locationData.city ?? "",
        state: locationData.state ?? "",
        zip: locationData.zip ?? "",
        phone: locationData.phone ?? "",
        email: locationData.email ?? "",
        restaurant_id: locationData.restaurant_id ?? "",
        operating_hours: locationData.operating_hours ?? {},
        created_at: locationData.created_at ?? new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("restaurant_locations")
        .insert(validLocationData)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, locationData: Partial<RestaurantLocation>) => {
    try {
      const { error } = await supabase
        .from("restaurant_locations")
        .update(locationData)
        .eq("id", id);
        
      if (error) throw error;
      
      const { data, error: getError } = await supabase
        .from("restaurant_locations")
        .select("*")
        .eq("id", id)
        .single();
        
      if (getError) throw getError;
      
      return data as unknown as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    return locationApi.softDelete(id);
  },

  softDelete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("restaurant_locations")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  },
};
