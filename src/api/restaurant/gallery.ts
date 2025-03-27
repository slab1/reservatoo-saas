
import { supabase } from "../../integrations/supabase/client";
import { handleApiError } from "../utils";
import { RestaurantGalleryImage } from "../types";

/**
 * Restaurant gallery operations
 */
export const restaurantGalleryApi = {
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
