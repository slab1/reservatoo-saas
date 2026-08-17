import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, MessageSquare, Trash2, Reply } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { format } from "date-fns";
import { reviewsApi, ReviewWithUser, ReviewReply } from "@/api/reviews";

interface ReviewManagementTabProps {
  restaurantId?: string;
  restaurantName?: string;
}

export function ReviewManagementTab({ restaurantId, restaurantName }: ReviewManagementTabProps) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<ReviewWithUser[]>([]);
  const [repliesByReview, setRepliesByReview] = useState<Record<string, ReviewReply[]>>({});
  const [loading, setLoading] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!restaurantId) return;
    setLoading(true);
    try {
      const [reviewsData, repliesData] = await Promise.all([
        reviewsApi.getByRestaurantId(restaurantId),
        reviewsApi.getRepliesByRestaurantId(restaurantId),
      ]);
      reviewsData.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setReviews(reviewsData);
      const grouped: Record<string, ReviewReply[]> = {};
      for (const reply of repliesData) {
        if (!grouped[reply.review_id]) grouped[reply.review_id] = [];
        grouped[reply.review_id].push(reply);
      }
      setRepliesByReview(grouped);
    } catch (error) {
      console.error("Failed to load reviews:", error);
      toast.error("Failed to load reviews");
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmitReply = async (reviewId: string) => {
    const body = (replyDrafts[reviewId] || "").trim();
    if (!user) {
      toast.error("You must be signed in to reply");
      return;
    }
    if (!body) {
      toast.error("Write a reply first");
      return;
    }
    if (!restaurantId) return;

    setSubmitting(reviewId);
    try {
      const ok = await reviewsApi.createReply({
        review_id: reviewId,
        restaurant_id: restaurantId,
        user_id: user.id,
        body,
      });
      if (ok) {
        toast.success("Reply published");
        setReplyDrafts((d) => ({ ...d, [reviewId]: "" }));
        await load();
      } else {
        toast.error("Failed to publish reply");
      }
    } finally {
      setSubmitting(null);
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    const ok = await reviewsApi.deleteReply(replyId);
    if (ok) {
      toast.success("Reply removed");
      await load();
    } else {
      toast.error("Failed to remove reply");
    }
  };

  if (!restaurantId) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Select a restaurant to manage its reviews.
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="py-6">
              <div className="flex items-center gap-3 mb-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div>
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20 mt-1" />
                </div>
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Guest Reviews{restaurantName ? ` — ${restaurantName}` : ""}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reviews.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No reviews yet for this restaurant.
            </p>
          ) : (
            <div className="space-y-6">
              {reviews.map((review) => (
                <div key={review.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-1">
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
                      <div className="text-sm mt-1">
                        {review.title && <span className="font-medium">{review.title}. </span>}
                        {review.content}
                      </div>
                      <div className="text-xs text-muted-foreground mt-2">
                        {review.user
                          ? `${review.user.first_name} ${review.user.last_name}`
                          : "Anonymous"}{" "}
                        · {format(new Date(review.created_at), "MMM d, yyyy")}
                      </div>
                    </div>
                  </div>

                  {(repliesByReview[review.id] || []).map((reply) => (
                    <div
                      key={reply.id}
                      className="mt-3 border-l-2 border-primary/20 pl-3"
                    >
                      <div className="rounded-lg bg-primary/5 p-3">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-semibold text-primary">
                            <Reply className="h-3 w-3 inline mr-1" />
                            Our response
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(reply.created_at), "MMM d, yyyy")}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                              title="Remove reply"
                              onClick={() => handleDeleteReply(reply.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                        <div className="text-sm mt-1">{reply.body}</div>
                      </div>
                    </div>
                  ))}

                  <div className="mt-3 space-y-2">
                    <Textarea
                      placeholder="Reply publicly to this review…"
                      value={replyDrafts[review.id] || ""}
                      onChange={(e) =>
                        setReplyDrafts((d) => ({ ...d, [review.id]: e.target.value }))
                      }
                      rows={2}
                    />
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        disabled={submitting === review.id}
                        onClick={() => handleSubmitReply(review.id)}
                      >
                        {submitting === review.id ? "Publishing…" : "Publish reply"}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}