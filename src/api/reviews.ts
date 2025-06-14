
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
    avatar_url?: string;
  };
  user_has_liked?: boolean;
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
        user: review.profiles || { first_name: "", last_name: "" }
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

  addReview: async (review: Omit<Review, "id" | "created_at" | "updated_at" | "helpful_count" | "owner_response" | "owner_response_at">): Promise<Review | null> => {
    return reviewsApi.create(review);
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
  },

  likeReview: async (reviewId: string, userId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("review_likes")
        .insert({ review_id: reviewId, user_id: userId });

      if (error) throw error;

      // Update helpful count by incrementing it
      const { error: updateError } = await supabase.rpc('increment_helpful_count', {
        review_id: reviewId
      });

      if (updateError) {
        // Fallback: manually increment
        const { data: currentReview } = await supabase
          .from("restaurant_reviews")
          .select("helpful_count")
          .eq("id", reviewId)
          .single();

        if (currentReview) {
          await supabase
            .from("restaurant_reviews")
            .update({ helpful_count: currentReview.helpful_count + 1 })
            .eq("id", reviewId);
        }
      }
      
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  unlikeReview: async (reviewId: string, userId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("review_likes")
        .delete()
        .eq("review_id", reviewId)
        .eq("user_id", userId);

      if (error) throw error;

      // Update helpful count by decrementing it
      const { error: updateError } = await supabase.rpc('decrement_helpful_count', {
        review_id: reviewId
      });

      if (updateError) {
        // Fallback: manually decrement
        const { data: currentReview } = await supabase
          .from("restaurant_reviews")
          .select("helpful_count")
          .eq("id", reviewId)
          .single();

        if (currentReview && currentReview.helpful_count > 0) {
          await supabase
            .from("restaurant_reviews")
            .update({ helpful_count: currentReview.helpful_count - 1 })
            .eq("id", reviewId);
        }
      }
      
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  getUserLikes: async (userId: string): Promise<string[]> => {
    try {
      const { data, error } = await supabase
        .from("review_likes")
        .select("review_id")
        .eq("user_id", userId);

      if (error) throw error;
      return (data || []).map(like => like.review_id);
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  reportReview: async (report: { review_id: string; user_id: string; reason: string; description?: string }): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("review_reports")
        .insert(report);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  }
};
