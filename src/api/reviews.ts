
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";

export interface Review {
  id: string;
  restaurant_id: string;
  user_id: string;
  rating: number;
  comment?: string;
  created_at: string;
  updated_at: string;
  helpful_count: number;
  owner_response?: string;
  owner_response_at?: string;
}

export interface ReviewWithUser extends Review {
  user: {
    first_name: string;
    last_name: string;
  };
}

export const reviewsApi = {
  getByRestaurantId: async (restaurantId: string): Promise<ReviewWithUser[]> => {
    try {
      const { data, error } = await supabase
        .from("restaurant_reviews")
        .select(`
          *,
          profiles:user_id (
            first_name,
            last_name
          )
        `)
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data || []).map(review => ({
        ...review,
        user: review.profiles as any || { first_name: "", last_name: "" }
      })) as ReviewWithUser[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  create: async (review: Omit<Review, "id" | "created_at" | "updated_at" | "helpful_count" | "owner_response" | "owner_response_at">): Promise<Review | null> => {
    try {
      const { data, error } = await supabase
        .from("restaurant_reviews")
        .insert(review)
        .select()
        .single();

      if (error) throw error;
      return data as Review;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  update: async (id: string, updates: Partial<Pick<Review, "rating" | "comment">>): Promise<Review | null> => {
    try {
      const { data, error } = await supabase
        .from("restaurant_reviews")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Review;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  delete: async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("restaurant_reviews")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  addOwnerResponse: async (reviewId: string, response: string): Promise<Review | null> => {
    try {
      const { data, error } = await supabase
        .from("restaurant_reviews")
        .update({
          owner_response: response,
          owner_response_at: new Date().toISOString()
        })
        .eq("id", reviewId)
        .select()
        .single();

      if (error) throw error;
      return data as Review;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  }
};
