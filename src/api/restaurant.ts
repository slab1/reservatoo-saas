
import { supabase } from "../integrations/supabase/client";
import { handleApiError } from "./utils";
import { Restaurant } from "./types";

export const restaurantApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase.from("restaurants").select("*");
      if (error) {
        console.error("Supabase error in getAll:", error);
        return handleApiError(error);
      }
      console.log("Fetched Restaurants:", data);
      return data as unknown as Restaurant[];
    } catch (error) {
      console.error("Caught error in getAll:", error);
      return handleApiError(error);
    }
  },

  getByLocationId: async (locationId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*")
        .eq("restaurant_location_id", locationId)
        .order("reservation_date", { ascending: true });
      if (error) {
        console.error("Supabase error in getByLocationId:", error);
        return handleApiError(error);
      }
      return data;
    } catch (error) {
      console.error("Caught error in getByLocationId:", error);
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select("*")
        .eq("id", id)
        .single();
      if (error) {
        console.error("Supabase error in getById:", error);
        return handleApiError(error);
      }
      console.log("Fetched Restaurant Details:", data);
      return data as unknown as Restaurant;
    } catch (error) {
      console.error("Caught error in getById:", error);
      return handleApiError(error);
    }
  },

  create: async (restaurant: Partial<Restaurant>) => {
    try {
      // Convert features and opening_hours to string if they are objects
      const features = typeof restaurant.features === 'object' 
        ? JSON.stringify(restaurant.features) 
        : restaurant.features;

      const opening_hours = typeof restaurant.opening_hours === 'object'
        ? JSON.stringify(restaurant.opening_hours)
        : restaurant.opening_hours;

      const formattedRestaurant = {
        name: restaurant.name || "",
        cuisine: restaurant.cuisine || "",
        description: restaurant.description || "",
        price: restaurant.price || "",
        image_url: restaurant.image_url || "",
        rating: restaurant.rating || 0,
        features: typeof features === 'boolean' || typeof features === 'number' ? String(features) : (features || ""),
        opening_hours: typeof opening_hours === 'boolean' || typeof opening_hours === 'number' ? String(opening_hours) : (opening_hours || "{}"),
        adminId: restaurant.admin_id || "", // Map admin_id to adminId for DB
        created_at: restaurant.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("restaurants")
        .insert(formattedRestaurant)
        .select("*")
        .single();

      if (error) {
        console.error("Supabase error in create:", error);
        return handleApiError(error);
      }
      return data as unknown as Restaurant;
    } catch (error) {
      console.error("Caught error in create:", error);
      return handleApiError(error);
    }
  },

  update: async (id: string, updates: Partial<Restaurant>) => {
    try {
      // Convert features and opening_hours to string if they are objects
      const features = typeof updates.features === 'object' 
        ? JSON.stringify(updates.features) 
        : updates.features;

      const opening_hours = typeof updates.opening_hours === 'object'
        ? JSON.stringify(updates.opening_hours)
        : updates.opening_hours;

      const formattedUpdates = {
        name: updates.name,
        cuisine: updates.cuisine || "",
        description: updates.description || "",
        price: updates.price || "",
        image_url: updates.image_url || "",
        rating: updates.rating || 0,
        features: typeof features === 'boolean' || typeof features === 'number' ? String(features) : (features || ""),
        opening_hours: typeof opening_hours === 'boolean' || typeof opening_hours === 'number' ? String(opening_hours) : (opening_hours || "{}"),
        adminId: updates.admin_id || "", // Map admin_id to adminId for DB
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("restaurants")
        .update(formattedUpdates)
        .eq("id", id)
        .select("*");

      if (error) {
        console.error("Supabase error in update:", error);
        return handleApiError(error);
      }
      return data as unknown as Restaurant[];
    } catch (error) {
      console.error("Caught error in update:", error);
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .delete()
        .eq("id", id)
        .select("id")
        .single();

      if (error) {
        console.error("Supabase error in delete:", error);
        return handleApiError(error);
      }
      return data;
    } catch (error) {
      console.error("Caught error in delete:", error);
      return handleApiError(error);
    }
  },
};

export default restaurantApi;
