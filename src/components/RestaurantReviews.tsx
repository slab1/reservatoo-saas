
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Star, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ReviewForm } from "./ReviewForm";

interface Review {
  id: string;
  restaurant_id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
  user: {
    first_name: string;
    last_name: string;
  };
}

interface RestaurantReviewsProps {
  restaurantId: string;
}

export function RestaurantReviews({ restaurantId }: RestaurantReviewsProps) {
  const { 
    data: reviews, 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["restaurant-reviews", restaurantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("restaurant_reviews")
        .select(`
          *,
          user:user_id (
            first_name,
            last_name
          )
        `)
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as unknown as Review[];
    }
  });

  const averageRating = reviews?.length 
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : "N/A";

  return (
    <div className="mt-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <h2 className="text-2xl font-bold">Guest Reviews</h2>
        {reviews?.length > 0 && (
          <div className="flex items-center mt-2 md:mt-0">
            <div className="flex items-center bg-yellow-50 text-yellow-700 px-3 py-1 rounded">
              <Star className="h-5 w-5 fill-yellow-400 text-yellow-400 mr-1" />
              <span className="font-semibold">{averageRating}</span>
              <span className="text-sm ml-1">({reviews.length} reviews)</span>
            </div>
          </div>
        )}
      </div>

      <ReviewForm restaurantId={restaurantId} onReviewSubmitted={refetch} />

      {isLoading ? (
        <div className="text-center py-8">Loading reviews...</div>
      ) : error ? (
        <div className="text-center py-8 text-red-500">
          Error loading reviews. Please try again later.
        </div>
      ) : reviews?.length === 0 ? (
        <div className="text-center py-8 bg-muted rounded-lg mt-6">
          <p className="text-muted-foreground">No reviews yet. Be the first to review!</p>
        </div>
      ) : (
        <div className="space-y-6 mt-6">
          {reviews?.map((review) => (
            <div key={review.id} className="border rounded-lg p-4">
              <div className="flex justify-between items-start">
                <div className="flex items-center">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mr-3">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="font-medium">
                      {review.user 
                        ? `${review.user.first_name} ${review.user.last_name}` 
                        : "Anonymous"}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(review.created_at), "MMM d, yyyy")}
                    </div>
                  </div>
                </div>
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star 
                      key={star} 
                      className={`h-4 w-4 ${
                        star <= review.rating 
                          ? "text-yellow-400 fill-yellow-400" 
                          : "text-gray-300"
                      }`} 
                    />
                  ))}
                </div>
              </div>
              <div className="mt-3">
                {review.comment}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
