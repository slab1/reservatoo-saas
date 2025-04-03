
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

export interface ReviewReport {
  id: string;
  review_id: string;
  user_id: string;
  reason: string;
  description?: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  created_at: string;
}

// Mock data as a fallback when database tables aren't ready yet
const mockReviews: Review[] = [
  {
    id: "1",
    restaurant_id: "1",
    user_id: "1",
    rating: 4,
    comment: "Great food and atmosphere!",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    helpful_count: 2,
    user: {
      first_name: "John",
      last_name: "Doe",
      email: "john@example.com"
    }
  },
  {
    id: "2",
    restaurant_id: "1",
    user_id: "2",
    rating: 5,
    comment: "Amazing service and delicious dishes",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    helpful_count: 3,
    user: {
      first_name: "Jane",
      last_name: "Smith",
      email: "jane@example.com"
    }
  }
];

export const reviewsApi = {
  getByRestaurantId: async (restaurantId: string): Promise<Review[]> => {
    try {
      // Try to query from the database first
      try {
        const { data, error } = await supabase
          .from('restaurant_reviews')
          .select(`
            *,
            user:profiles(
              first_name,
              last_name,
              email,
              avatar_url
            )
          `)
          .eq('restaurant_id', restaurantId);

        if (error) throw error;
        
        // Handle cases where user relation may not be found
        const reviews = data?.map(review => {
          // If user is null or an error object, set it to undefined
          if (!review.user || typeof review.user === 'string' || (review.user as any).error) {
            return {
              ...review,
              user: undefined
            } as Review;
          }
          return review as unknown as Review;
        }) || [];
        
        return reviews;
      } catch (error) {
        console.error("Falling back to mock data:", error);
        // Return mock data filtered by restaurant_id
        return mockReviews.filter(review => review.restaurant_id === restaurantId);
      }
    } catch (error) {
      console.error("Error fetching reviews:", error);
      return [];
    }
  },
  
  addReview: async (review: Omit<Review, 'id' | 'created_at' | 'updated_at' | 'helpful_count'>): Promise<Review> => {
    try {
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
        return data as unknown as Review;
      } catch (error) {
        console.error("Falling back to mock data:", error);
        // Create a mock review
        const newReview: Review = {
          id: Math.random().toString(36).substring(2, 9),
          restaurant_id: review.restaurant_id,
          user_id: review.user_id,
          rating: review.rating,
          comment: review.comment,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          helpful_count: 0
        };
        
        mockReviews.push(newReview);
        return newReview;
      }
    } catch (error) {
      console.error("Error adding review:", error);
      throw error;
    }
  },
  
  updateReview: async (id: string, review: Partial<Review>): Promise<Review> => {
    try {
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
        return data as unknown as Review;
      } catch (error) {
        console.error("Falling back to mock data:", error);
        // Update mock review
        const reviewIndex = mockReviews.findIndex(r => r.id === id);
        if (reviewIndex >= 0) {
          mockReviews[reviewIndex] = {
            ...mockReviews[reviewIndex],
            ...review,
            updated_at: new Date().toISOString()
          };
          return mockReviews[reviewIndex];
        }
        throw new Error("Review not found");
      }
    } catch (error) {
      console.error("Error updating review:", error);
      throw error;
    }
  },
  
  deleteReview: async (id: string): Promise<void> => {
    try {
      try {
        const { error } = await supabase
          .from('restaurant_reviews')
          .delete()
          .eq('id', id);
        
        if (error) throw error;
      } catch (error) {
        console.error("Falling back to mock data:", error);
        // Remove from mock reviews
        const index = mockReviews.findIndex(review => review.id === id);
        if (index !== -1) {
          mockReviews.splice(index, 1);
        }
      }
    } catch (error) {
      console.error("Error deleting review:", error);
      throw error;
    }
  },
  
  likeReview: async (reviewId: string, userId: string): Promise<void> => {
    try {
      try {
        // First increment the helpful_count on the review
        try {
          // Instead of using RPC, do a direct update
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
        } catch (error) {
          console.error("Error updating helpful count:", error);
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
        console.error("Falling back to mock data:", error);
        // Update mock data
        const reviewIndex = mockReviews.findIndex(r => r.id === reviewId);
        if (reviewIndex >= 0) {
          mockReviews[reviewIndex].helpful_count += 1;
          mockReviews[reviewIndex].user_has_liked = true;
        }
      }
    } catch (error) {
      console.error("Error liking review:", error);
      throw error;
    }
  },
  
  unlikeReview: async (reviewId: string, userId: string): Promise<void> => {
    try {
      try {
        // First decrement the helpful_count on the review
        try {
          // Instead of using RPC, do a direct update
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
        } catch (error) {
          console.error("Error updating helpful count:", error);
        }
        
        // Then remove the like record
        const { error } = await supabase
          .from('review_likes')
          .delete()
          .eq('review_id', reviewId)
          .eq('user_id', userId);
        
        if (error) throw error;
      } catch (error) {
        console.error("Falling back to mock data:", error);
        // Update mock data
        const reviewIndex = mockReviews.findIndex(r => r.id === reviewId);
        if (reviewIndex >= 0 && mockReviews[reviewIndex].helpful_count > 0) {
          mockReviews[reviewIndex].helpful_count -= 1;
          mockReviews[reviewIndex].user_has_liked = false;
        }
      }
    } catch (error) {
      console.error("Error unliking review:", error);
      throw error;
    }
  },
  
  getUserLikes: async (userId: string): Promise<string[]> => {
    try {
      try {
        const { data, error } = await supabase
          .from('review_likes')
          .select('review_id')
          .eq('user_id', userId);
        
        if (error) throw error;
        return data?.map(like => like.review_id) || [];
      } catch (error) {
        console.error("Falling back to mock data:", error);
        // Return mocked user likes
        return mockReviews
          .filter(review => review.user_has_liked && review.user_id === userId)
          .map(review => review.id);
      }
    } catch (error) {
      console.error("Error fetching user likes:", error);
      return [];
    }
  },
  
  reportReview: async (report: Omit<ReviewReport, 'id' | 'created_at' | 'status'>): Promise<void> => {
    try {
      // Since we can't verify if the table exists in the current schema
      // we'll wrap this in a try-catch and use console.error for debugging
      console.log("Attempting to report review:", report);
      
      try {
        // Try to insert using raw SQL query instead of .from() method to avoid type errors
        const { error } = await supabase.rpc('report_review', {
          p_review_id: report.review_id,
          p_user_id: report.user_id,
          p_reason: report.reason,
          p_description: report.description || null
        });
        
        if (error) {
          console.error("Error from Supabase RPC:", error);
          
          // Fallback to direct insert if RPC doesn't exist
          const directInsertResult = await supabase.from('review_reports' as any)
            .insert({
              review_id: report.review_id,
              user_id: report.user_id,
              reason: report.reason,
              description: report.description,
              status: 'pending'
            });
            
          if (directInsertResult.error) {
            console.error("Error from direct insert:", directInsertResult.error);
            throw directInsertResult.error;
          }
        }
      } catch (error) {
        console.error("Error reporting review:", error);
        // No mock implementation for reports since they're not displayed client-side
      }
    } catch (error) {
      console.error("Error reporting review:", error);
      throw error;
    }
  }
};
