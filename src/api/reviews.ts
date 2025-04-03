
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";

// This file contains mock implementations for review functionality
// since the actual tables don't exist in the database yet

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
  };
}

export interface ReviewLike {
  id: string;
  review_id: string;
  user_id: string;
  created_at: string;
}

// Mock data for reviews
const MOCK_REVIEWS: Review[] = [
  {
    id: "1",
    restaurant_id: "800e0ffd-df9d-427a-9321-d3c657f76fce",
    user_id: "mock-user-1",
    rating: 5,
    comment: "Incredible experience! The food was amazing and service impeccable.",
    created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    helpful_count: 12,
    user: {
      first_name: "John",
      last_name: "Doe",
      email: "john@example.com"
    }
  },
  {
    id: "2",
    restaurant_id: "800e0ffd-df9d-427a-9321-d3c657f76fce",
    user_id: "mock-user-2",
    rating: 4,
    comment: "Great food, but the wait was a bit long. Would still recommend!",
    created_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    helpful_count: 8,
    user: {
      first_name: "Jane",
      last_name: "Smith",
      email: "jane@example.com"
    }
  }
];

const MOCK_LIKES: ReviewLike[] = [
  {
    id: "1",
    review_id: "1",
    user_id: "mock-user-2",
    created_at: new Date().toISOString()
  },
  {
    id: "2",
    review_id: "2",
    user_id: "mock-user-1",
    created_at: new Date().toISOString()
  }
];

export const reviewsApi = {
  getByRestaurantId: async (restaurantId: string): Promise<Review[]> => {
    // Mock implementation - return filtered mock data
    return MOCK_REVIEWS.filter(review => review.restaurant_id === restaurantId);
  },
  
  addReview: async (review: Omit<Review, 'id' | 'created_at' | 'updated_at' | 'helpful_count'>): Promise<Review> => {
    // Mock implementation - create a new review object
    const newReview: Review = {
      id: Math.random().toString(36).substring(2, 15),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      helpful_count: 0,
      ...review
    };
    
    // In a real implementation, this would add the review to the database
    return newReview;
  },
  
  updateReview: async (id: string, review: Partial<Review>): Promise<Review> => {
    // Mock implementation
    const existingReview = MOCK_REVIEWS.find(r => r.id === id);
    if (!existingReview) {
      throw new Error("Review not found");
    }
    
    // In a real implementation, this would update the review in the database
    return {
      ...existingReview,
      ...review,
      updated_at: new Date().toISOString()
    };
  },
  
  deleteReview: async (id: string): Promise<void> => {
    // Mock implementation - in a real implementation, this would delete the review
    return;
  },
  
  likeReview: async (reviewId: string, userId: string): Promise<void> => {
    // Mock implementation - in a real implementation, this would add a like to the review
    return;
  },
  
  unlikeReview: async (reviewId: string, userId: string): Promise<void> => {
    // Mock implementation - in a real implementation, this would remove a like from the review
    return;
  },
  
  getUserLikes: async (userId: string): Promise<string[]> => {
    // Mock implementation - return review IDs that the user has liked
    return MOCK_LIKES.filter(like => like.user_id === userId).map(like => like.review_id);
  }
};
