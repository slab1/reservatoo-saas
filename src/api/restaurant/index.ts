import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { Restaurant } from "../types";
import { restaurantGalleryApi } from "./gallery";

export const restaurantApi = {
  getAll: async (): Promise<Restaurant[]> => {
    try {
      console.log("Fetching restaurants with locations...");
      const { data, error } = await supabase
        .from("restaurants")
        .select(`
          *,
          locations:restaurant_locations(*)
        `);

      if (error) {
        console.error("Database error:", error);
        throw error;
      }
      
      console.log("Raw restaurant data:", data);
      
      if (!data) {
        console.log("No data returned from query");
        return [];
      }

      // Filter out any null entries and ensure we have valid data
      const validRestaurants = data.filter(restaurant => restaurant && restaurant.id);
      console.log("Valid restaurants after filtering:", validRestaurants.length);
      
      return validRestaurants as Restaurant[];
    } catch (error) {
      console.error("Error in restaurantApi.getAll:", error);
      handleApiError(error);
      return [];
    }
  },

  getById: async (id: string): Promise<Restaurant | null> => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select(`
          *,
          locations:restaurant_locations(*),
          menuCategories:menu_categories(*),
          gallery:restaurant_gallery(*)
        `)
        .eq("id", id)
        .single();

      if (error) throw error;
      return data as Restaurant;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  create: async (restaurant: Omit<Restaurant, "id" | "created_at" | "updated_at" | "locations" | "menuCategories" | "gallery">): Promise<Restaurant | null> => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .insert(restaurant)
        .select()
        .single();

      if (error) throw error;
      return data as Restaurant;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  update: async (id: string, updates: Partial<Omit<Restaurant, "id" | "created_at" | "updated_at" | "locations" | "menuCategories" | "gallery">>): Promise<Restaurant | null> => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Restaurant;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  delete: async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("restaurants")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  // Gallery methods
  getGallery: restaurantGalleryApi.getGallery,
  addGalleryImage: restaurantGalleryApi.addGalleryImage,
  deleteGalleryImage: restaurantGalleryApi.deleteGalleryImage,
  updateGalleryImage: restaurantGalleryApi.updateGalleryImage
};

export default restaurantApi;
