
import { supabase } from "../integrations/supabase/client";
import { handleApiError } from "./utils";
import { Restaurant, RestaurantGalleryImage } from "./types";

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
      // First get the restaurant details
      const { data: restaurant, error: restaurantError } = await supabase
        .from("restaurants")
        .select("*")
        .eq("id", id)
        .single();
      
      if (restaurantError) {
        console.error("Supabase error in getById (restaurant):", restaurantError);
        return handleApiError(restaurantError);
      }
      
      // Then get the locations for this restaurant
      const { data: locations, error: locationsError } = await supabase
        .from("restaurant_locations")
        .select("*")
        .eq("restaurant_id", id);
      
      if (locationsError) {
        console.error("Supabase error in getById (locations):", locationsError);
        return handleApiError(locationsError);
      }
      
      // Get menu categories and items for this restaurant
      const { data: menuCategories, error: menuCategoriesError } = await supabase
        .from("menu_categories")
        .select("*, menu_items(*)");
      
      if (menuCategoriesError) {
        console.error("Supabase error in getById (menu categories):", menuCategoriesError);
        return handleApiError(menuCategoriesError);
      }
      
      // Get gallery images for this restaurant
      const { data: gallery, error: galleryError } = await supabase
        .from("restaurant_gallery")
        .select("*")
        .eq("restaurant_id", id);
        
      if (galleryError) {
        console.error("Supabase error in getById (gallery):", galleryError);
        return handleApiError(galleryError);
      }
      
      // Combine all the data
      const result = {
        ...restaurant,
        locations: locations,
        menuCategories: menuCategories,
        gallery: gallery || [],
      };
      
      console.log("Fetched Restaurant Details:", result);
      return result as unknown as Restaurant;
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

  delete: async (id: string, reason: string = "") => {
    try {
      // Log the deletion reason first
      await supabase
        .from("restaurant_deletion_logs")
        .insert({
          restaurant_id: id,
          reason: reason,
          deleted_at: new Date().toISOString()
        });

      // Now delete the restaurant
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
  
  // Gallery methods
  getGallery: async (restaurantId: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_gallery")
        .select("*")
        .eq("restaurant_id", restaurantId);
        
      if (error) {
        console.error("Supabase error in getGallery:", error);
        return handleApiError(error);
      }
      
      return data as RestaurantGalleryImage[];
    } catch (error) {
      console.error("Caught error in getGallery:", error);
      return handleApiError(error);
    }
  },
  
  addGalleryImage: async (image: Partial<RestaurantGalleryImage>) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_gallery")
        .insert({
          restaurant_id: image.restaurant_id,
          url: image.url,
          caption: image.caption || ""
        })
        .select()
        .single();
        
      if (error) {
        console.error("Supabase error in addGalleryImage:", error);
        return handleApiError(error);
      }
      
      return data as RestaurantGalleryImage;
    } catch (error) {
      console.error("Caught error in addGalleryImage:", error);
      return handleApiError(error);
    }
  },
  
  deleteGalleryImage: async (id: string) => {
    try {
      const { error } = await supabase
        .from("restaurant_gallery")
        .delete()
        .eq("id", id);
        
      if (error) {
        console.error("Supabase error in deleteGalleryImage:", error);
        return handleApiError(error);
      }
      
      return true;
    } catch (error) {
      console.error("Caught error in deleteGalleryImage:", error);
      return handleApiError(error);
    }
  },
  
  updateGalleryImage: async (id: string, updates: Partial<RestaurantGalleryImage>) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_gallery")
        .update({
          url: updates.url,
          caption: updates.caption
        })
        .eq("id", id)
        .select()
        .single();
        
      if (error) {
        console.error("Supabase error in updateGalleryImage:", error);
        return handleApiError(error);
      }
      
      return data as RestaurantGalleryImage;
    } catch (error) {
      console.error("Caught error in updateGalleryImage:", error);
      return handleApiError(error);
    }
  }
};

export default restaurantApi;
