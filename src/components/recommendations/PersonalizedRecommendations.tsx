import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { optimizedRecommendationService } from "@/services/optimizedRecommendationService";
import { RestaurantCard } from "@/components/RestaurantCard";
import { ErrorDisplay } from "@/components/restaurants/ErrorDisplay";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Search } from "lucide-react";
import { getRestaurantHref } from "@/lib/restaurantUrl";
import type { Restaurant } from "@/api/types";

export function PersonalizedRecommendations() {
  const navigate = useNavigate();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["personalized-recommendations"],
    queryFn: async () => {
      const result = await optimizedRecommendationService.getPersonalizedRecommendations({}, 6);
      return result.restaurants as Restaurant[];
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const recommendations = data ?? [];

  const handleRestaurantClick = (restaurant: Restaurant) => {
    navigate(getRestaurantHref(restaurant as any));
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 className="text-2xl font-bold tracking-tight">Recommended for You</h2>
        </div>
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          role="status"
          aria-label="Loading recommendations"
          aria-live="polite"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-card rounded-xl overflow-hidden shadow-sm border">
              <Skeleton className="h-48 w-full rounded-none" />
              <div className="p-5 space-y-3">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div role="status" aria-live="polite">
        <ErrorDisplay
          message={error instanceof Error ? error.message : "Failed to load recommendations. Please try again."}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (recommendations.length === 0) {
    return (
      <Card className="rounded-xl shadow-sm bg-background border">
        <CardContent className="text-center py-12 px-6" role="status" aria-live="polite">
          <div className="bg-muted inline-flex rounded-full p-6 mb-4">
            <Search className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No recommendations yet</h3>
          <p className="text-muted-foreground mb-4 max-w-md mx-auto">
            We&apos;re learning your taste — start browsing and we&apos;ll personalize picks for you.
          </p>
          <Button onClick={() => navigate("/restaurants")} className="rounded-xl min-h-[44px] shadow-sm transition-colors duration-200">
            Discover restaurants
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6" role="region" aria-label="Personalized recommendations">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
        <h2 className="text-2xl font-bold tracking-tight">Recommended for You</h2>
        <span className="text-sm text-muted-foreground font-normal hidden sm:inline">
          — picked for your taste
        </span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {recommendations.map((restaurant) => (
          <div key={restaurant.id} className="transition-all duration-200">
            <RestaurantCard
              restaurant={restaurant}
              onClick={() => handleRestaurantClick(restaurant)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
