
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";

export interface Review {
  id: string;
  restaurant_id: string;
  user_id: string;
  rating: number;
  title?: string;
  content?: string;
  created_at: string;
  updated_at: string;
  helpful_count: number;
  is_verified?: boolean;
}

export interface ReviewWithUser extends Review {
  user: {
    first_name: string;
    last_name: string;
    avatar_url?: string;
  };
  user_has_liked?: boolean;
}

export interface ReviewReply {
  id: string;
  review_id: string;
  restaurant_id: string;
  user_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  restaurant?: {
    name: string;
    avatar_url?: string | null;
  } | null;
}

export const reviewsApi = {
  getByRestaurantId: async (restaurantId: string): Promise<ReviewWithUser[]> => {
    try {
      const { data, error } = await supabase
        .from("reviews")
        .select(`
          *,
          profiles:user_id (
            first_name,
            last_name,
            avatar_url,
            full_name
          )
        `)
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data || []).map((review: any) => ({
        ...review,
        user: {
          first_name: review.profiles?.first_name || review.profiles?.full_name?.split(' ')[0] || "",
          last_name: review.profiles?.last_name || review.profiles?.full_name?.split(' ').slice(1).join(' ') || "",
          avatar_url: review.profiles?.avatar_url
        }
      })) as ReviewWithUser[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  create: async (review: { restaurant_id: string; user_id: string; rating: number; title?: string; content?: string }): Promise<Review | null> => {
    try {
      const { data, error } = await supabase
        .from("reviews")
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

  addReview: async (review: { restaurant_id: string; user_id: string; rating: number; title?: string; content?: string }): Promise<Review | null> => {
    return reviewsApi.create(review);
  },

  update: async (id: string, updates: Partial<Pick<Review, "rating" | "title" | "content">>): Promise<Review | null> => {
    try {
      const { data, error } = await supabase
        .from("reviews")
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
        .from("reviews")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  likeReview: async (reviewId: string, userId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("review_likes")
        .insert({ review_id: reviewId, user_id: userId });

      if (error) throw error;

      // Manually increment helpful count
      const { data: currentReview } = await supabase
        .from("reviews")
        .select("helpful_count")
        .eq("id", reviewId)
        .single();

      if (currentReview) {
        await supabase
          .from("reviews")
          .update({ helpful_count: (currentReview.helpful_count || 0) + 1 })
          .eq("id", reviewId);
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

      // Manually decrement helpful count
      const { data: currentReview } = await supabase
        .from("reviews")
        .select("helpful_count")
        .eq("id", reviewId)
        .single();

      if (currentReview && (currentReview.helpful_count || 0) > 0) {
        await supabase
          .from("reviews")
          .update({ helpful_count: (currentReview.helpful_count || 0) - 1 })
          .eq("id", reviewId);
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
      return (data || []).map((like: any) => like.review_id);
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
  },

  // --- review replies (restaurant owner responses) ---

  getRepliesByRestaurantId: async (restaurantId: string): Promise<ReviewReply[]> => {
    try {
      const { data, error } = await supabase
        .from("review_replies")
        .select(`
          *,
          restaurant:restaurant_id (
            name,
            avatar_url
          )
        `)
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      return (data || []) as unknown as ReviewReply[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  createReply: async (input: {
    review_id: string;
    restaurant_id: string;
    user_id: string;
    body: string;
  }): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("review_replies")
        .insert(input);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  deleteReply: async (replyId: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("review_replies")
        .delete()
        .eq("id", replyId);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  }
};
