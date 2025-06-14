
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
          locations:restaurant_locations(
            id,
            restaurant_id,
            address,
            city,
            state,
            zip,
            phone,
            email,
            operating_hours,
            created_at,
            updated_at,
            deleted_at
          )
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
          locations:restaurant_locations(
            id,
            restaurant_id,
            address,
            city,
            state,
            zip,
            phone,
            email,
            operating_hours,
            created_at,
            updated_at,
            deleted_at
          ),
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
      const restaurantData = {
        name: restaurant.name,
        cuisine: restaurant.cuisine,
        description: restaurant.description,
        price: restaurant.price,
        image_url: restaurant.image_url,
        rating: restaurant.rating,
        features: restaurant.features,
        opening_hours: restaurant.opening_hours,
        admin_id: restaurant.admin_id
      };

      const { data, error } = await supabase
        .from("restaurants")
        .insert(restaurantData)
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
      const updateData = {
        name: updates.name,
        cuisine: updates.cuisine,
        description: updates.description,
        price: updates.price,
        image_url: updates.image_url,
        rating: updates.rating,
        features: updates.features,
        opening_hours: updates.opening_hours,
        admin_id: updates.admin_id
      };

      // Remove undefined values
      Object.keys(updateData).forEach(key => 
        updateData[key as keyof typeof updateData] === undefined && delete updateData[key as keyof typeof updateData]
      );

      const { data, error } = await supabase
        .from("restaurants")
        .update(updateData)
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
