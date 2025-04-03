
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";

export interface Review {
  id: string;
  restaurant_id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
  updated_at: string;
  helpful_count: number;
  user?: {
    first_name: string;
    last_name: string;
    email: string;
    avatar_url?: string;
  };
  user_has_liked?: boolean;
}

export interface ReviewLike {
  id: string;
  review_id: string;
  user_id: string;
  created_at: string;
}

export const reviewsApi = {
  getByRestaurantId: async (restaurantId: string): Promise<Review[]> => {
    try {
      const { data, error } = await supabase
        .from('restaurant_reviews')
        .select(`
          *,
          user:user_id(
            first_name,
            last_name,
            email,
            avatar_url
          )
        `)
        .eq('restaurant_id', restaurantId);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Error fetching reviews:", error);
      return [];
    }
  },
  
  addReview: async (review: Omit<Review, 'id' | 'created_at' | 'updated_at' | 'helpful_count'>): Promise<Review> => {
    try {
      const { data, error } = await supabase
        .from('restaurant_reviews')
        .insert({
          restaurant_id: review.restaurant_id,
          user_id: review.user_id,
          rating: review.rating,
          comment: review.comment
        })
        .select()
        .single();
        
      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error adding review:", error);
      throw error;
    }
  },
  
  updateReview: async (id: string, review: Partial<Review>): Promise<Review> => {
    try {
      const { data, error } = await supabase
        .from('restaurant_reviews')
        .update({
          rating: review.rating,
          comment: review.comment,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error("Error updating review:", error);
      throw error;
    }
  },
  
  deleteReview: async (id: string): Promise<void> => {
    try {
      const { error } = await supabase
        .from('restaurant_reviews')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    } catch (error) {
      console.error("Error deleting review:", error);
      throw error;
    }
  },
  
  likeReview: async (reviewId: string, userId: string): Promise<void> => {
    try {
      // First increment the helpful_count on the review
      const { error: updateError } = await supabase.rpc('increment_helpful_count', {
        review_id: reviewId
      });
      
      if (updateError) {
        // If the RPC isn't available, fallback to direct update
        const { data: review } = await supabase
          .from('restaurant_reviews')
          .select('helpful_count')
          .eq('id', reviewId)
          .single();
          
        if (review) {
          await supabase
            .from('restaurant_reviews')
            .update({ helpful_count: (review.helpful_count || 0) + 1 })
            .eq('id', reviewId);
        }
      }
      
      // Then add the like record
      const { error } = await supabase
        .from('review_likes')
        .insert({
          review_id: reviewId,
          user_id: userId
        });
      
      if (error) throw error;
    } catch (error) {
      console.error("Error liking review:", error);
      throw error;
    }
  },
  
  unlikeReview: async (reviewId: string, userId: string): Promise<void> => {
    try {
      // First decrement the helpful_count on the review
      const { error: updateError } = await supabase.rpc('decrement_helpful_count', {
        review_id: reviewId
      });
      
      if (updateError) {
        // If the RPC isn't available, fallback to direct update
        const { data: review } = await supabase
          .from('restaurant_reviews')
          .select('helpful_count')
          .eq('id', reviewId)
          .single();
          
        if (review && review.helpful_count > 0) {
          await supabase
            .from('restaurant_reviews')
            .update({ helpful_count: review.helpful_count - 1 })
            .eq('id', reviewId);
        }
      }
      
      // Then remove the like record
      const { error } = await supabase
        .from('review_likes')
        .delete()
        .eq('review_id', reviewId)
        .eq('user_id', userId);
      
      if (error) throw error;
    } catch (error) {
      console.error("Error unliking review:", error);
      throw error;
    }
  },
  
  getUserLikes: async (userId: string): Promise<string[]> => {
    try {
      const { data, error } = await supabase
        .from('review_likes')
        .select('review_id')
        .eq('user_id', userId);
      
      if (error) throw error;
      return data?.map(like => like.review_id) || [];
    } catch (error) {
      console.error("Error fetching user likes:", error);
      return [];
    }
  }
};
