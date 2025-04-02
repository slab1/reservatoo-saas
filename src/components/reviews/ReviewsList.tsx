
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Star, ThumbsUp, Flag, MessageSquare } from "lucide-react";
import { format } from "date-fns";
import { ReviewForm } from "@/components/ReviewForm";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

interface Review {
  id: string;
  user_id: string;
  restaurant_id: string;
  rating: number;
  comment: string;
  created_at: string;
  user: {
    first_name: string;
    last_name: string;
    avatar_url?: string;
  };
  helpful_count: number;
  user_has_liked?: boolean;
}

interface ReviewsListProps {
  restaurantId: string;
  limit?: number;
  showAddReview?: boolean;
}

export function ReviewsList({ restaurantId, limit = 5, showAddReview = true }: ReviewsListProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [hasUserReviewed, setHasUserReviewed] = useState(false);
  const [averageRating, setAverageRating] = useState<number | null>(null);

  useEffect(() => {
    fetchReviews();
  }, [restaurantId]);

  useEffect(() => {
    if (user) {
      checkUserReview();
    }
  }, [user, restaurantId]);

  async function fetchReviews() {
    try {
      setLoading(true);
      
      // In a real implementation, this would be a proper API call
      const { data, error } = await supabase
        .from("restaurant_reviews")
        .select(`
          *,
          user:user_id (
            first_name,
            last_name,
            avatar_url
          )
        `)
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false })
        .limit(limit);
      
      if (error) throw error;
      
      // Calculate average rating
      if (data && data.length > 0) {
        const total = data.reduce((sum, review) => sum + review.rating, 0);
        setAverageRating(parseFloat((total / data.length).toFixed(1)));
      }
      
      // Check if user has liked any reviews
      if (user) {
        const userLikes = await Promise.all(
          data.map(async (review) => {
            const { data: likeData } = await supabase
              .from("review_likes")
              .select("*")
              .eq("review_id", review.id)
              .eq("user_id", user.id)
              .single();
            
            return {
              ...review,
              user_has_liked: !!likeData
            };
          })
        );
        
        setReviews(userLikes);
      } else {
        setReviews(data || []);
      }
    } catch (error) {
      console.error("Error fetching reviews:", error);
    } finally {
      setLoading(false);
    }
  }

  async function checkUserReview() {
    try {
      const { data } = await supabase
        .from("restaurant_reviews")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .eq("user_id", user.id)
        .single();
      
      setHasUserReviewed(!!data);
    } catch (error) {
      // User hasn't reviewed
      setHasUserReviewed(false);
    }
  }

  const handleLikeReview = async (reviewId: string, currentlyLiked: boolean) => {
    if (!user) return;
    
    try {
      if (currentlyLiked) {
        // Unlike the review
        await supabase
          .from("review_likes")
          .delete()
          .eq("review_id", reviewId)
          .eq("user_id", user.id);
      } else {
        // Like the review
        await supabase
          .from("review_likes")
          .insert({
            review_id: reviewId,
            user_id: user.id
          });
      }
      
      // Update the reviews state
      setReviews(reviews.map(review => {
        if (review.id === reviewId) {
          return {
            ...review,
            helpful_count: currentlyLiked 
              ? review.helpful_count - 1 
              : review.helpful_count + 1,
            user_has_liked: !currentlyLiked
          };
        }
        return review;
      }));
    } catch (error) {
      console.error("Error updating review like:", error);
    }
  };

  const handleReviewSubmitted = () => {
    setShowForm(false);
    fetchReviews();
    setHasUserReviewed(true);
  };

  const renderStars = (rating: number) => {
    return Array(5).fill(0).map((_, index) => (
      <Star 
        key={index} 
        className={`h-4 w-4 ${index < rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"}`} 
      />
    ));
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Customer Reviews</CardTitle>
            <CardDescription>
              {averageRating ? (
                <div className="flex items-center mt-1">
                  <div className="flex mr-2">
                    {renderStars(Math.round(averageRating))}
                  </div>
                  <span className="font-medium">{averageRating}</span>
                  <span className="text-muted-foreground ml-1">({reviews.length} reviews)</span>
                </div>
              ) : (
                <span>No reviews yet</span>
              )}
            </CardDescription>
          </div>
          {showAddReview && user && !hasUserReviewed && !showForm && (
            <Button onClick={() => setShowForm(true)}>
              Write a Review
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {showForm && (
          <div className="mb-6 p-4 border rounded-lg">
            <ReviewForm 
              restaurantId={restaurantId} 
              onSubmitted={handleReviewSubmitted} 
              onCancel={() => setShowForm(false)}
            />
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-gray-300 h-10 w-10"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-300 rounded w-1/3 mb-2"></div>
                    <div className="h-3 bg-gray-300 rounded w-1/4 mb-3"></div>
                    <div className="h-3 bg-gray-300 rounded w-full mb-2"></div>
                    <div className="h-3 bg-gray-300 rounded w-5/6"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="mx-auto h-12 w-12 opacity-30 mb-2" />
            <p>No reviews yet. Be the first to review!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {reviews.map((review) => (
              <div key={review.id} className="pb-5 border-b last:border-0 last:pb-0">
                <div className="flex items-start gap-4">
                  <Avatar>
                    <AvatarImage src={review.user?.avatar_url} alt={review.user?.first_name} />
                    <AvatarFallback>
                      {review.user?.first_name?.[0]}{review.user?.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-medium">
                          {review.user?.first_name} {review.user?.last_name}
                        </h4>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <div className="flex mr-2">
                            {renderStars(review.rating)}
                          </div>
                          <time dateTime={review.created_at}>
                            {format(new Date(review.created_at), 'MMM d, yyyy')}
                          </time>
                        </div>
                      </div>
                    </div>
                    <p className="mt-2">{review.comment}</p>
                    <div className="flex gap-4 mt-3">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleLikeReview(review.id, !!review.user_has_liked)}
                        className={review.user_has_liked ? "text-primary" : ""}
                      >
                        <ThumbsUp className="h-4 w-4 mr-1" />
                        Helpful ({review.helpful_count})
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Flag className="h-4 w-4 mr-1" />
                        Report
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {reviews.length >= limit && (
              <Button variant="outline" className="w-full">
                Load More Reviews
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
