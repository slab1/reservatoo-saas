import { useQuery } from "@tanstack/react-query";
import { Search, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RestaurantCard } from "@/components/RestaurantCard";
import { optimizedRecommendationService } from "@/services/optimizedRecommendationService";
import { getRestaurantHref } from "@/lib/restaurantUrl";
import type { UnifiedFilters } from "@/lib/restaurantUrl";
import { useNavigate } from "react-router-dom";
import type { Restaurant } from "@/api/types";

interface DiscoveryEmptyStateProps {
  filters?: UnifiedFilters;
  onClear: () => void;
  onApplySuggestion?: (patch: Partial<UnifiedFilters>) => void;
  viewMode?: "grid" | "list";
}

export function DiscoveryEmptyState({
  filters,
  onClear,
  onApplySuggestion,
  viewMode = "grid",
}: DiscoveryEmptyStateProps) {
  const navigate = useNavigate();

  const { data: fallback, isLoading, isError, refetch } = useQuery({
    queryKey: ["discovery-fallback-recommendations"],
    queryFn: () => optimizedRecommendationService.getPopularRestaurants(6),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const hasActiveFilters = !!(
    filters?.q ||
    filters?.cuisine?.length ||
    filters?.price?.length ||
    filters?.rating ||
    filters?.city ||
    filters?.features?.length ||
    filters?.favoritesOnly
  );

  const contextLine = (() => {
    if (!hasActiveFilters) return "Try adjusting your search or browse our recommendations below.";
    const parts: string[] = [];
    if (filters?.q) parts.push(`"${filters.q}"`);
    if (filters?.cuisine?.length) parts.push(filters.cuisine.join(", "));
    if (filters?.city) parts.push(filters.city);
    if (filters?.price?.length) parts.push(filters.price.join(" "));
    if (filters?.rating) parts.push(`${filters.rating}+ stars`);
    return `No results for ${parts.slice(0, 3).join(" • ")}${parts.length > 3 ? " • ..." : ""}.`;
  })();

  const handleSuggestion = (patch: Partial<UnifiedFilters>) => {
    if (onApplySuggestion) onApplySuggestion(patch);
    else onClear();
  };

  const handleRestaurantClick = (restaurant: Restaurant) => {
    navigate(getRestaurantHref(restaurant as any));
  };

  return (
    <div
      className="space-y-8 min-h-[420px]"
      role="status"
      aria-live="polite"
      aria-label="No restaurants found, showing fallback recommendations"
    >
      {/* Empty illustration + CTA hierarchy */}
      <Card className="rounded-xl shadow-sm bg-background border">
        <CardContent className="text-center py-10 px-6">
          <div className="bg-muted inline-flex rounded-full p-6 mb-4">
            <Search className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No restaurants found</h3>
          <p className="text-muted-foreground mb-2 max-w-xl mx-auto">{contextLine}</p>
          <p className="text-sm text-muted-foreground mb-6 max-w-xl mx-auto">
            We couldn&apos;t find any restaurants matching your search criteria.
          </p>

          {/* Suggestion chips — keeps search context */}
          <div className="flex flex-wrap gap-2 justify-center mb-6" role="list" aria-label="Try these instead">
            <Badge
              variant="secondary"
              className="pl-3 pr-1 py-1.5 min-h-[36px] rounded-full flex items-center gap-1.5 text-sm"
              role="listitem"
            >
              <span>Try Italian</span>
              <button
                type="button"
                aria-label="Try Italian cuisine"
                onClick={() => handleSuggestion({ cuisine: ["italian"], price: undefined, rating: undefined, city: undefined })}
                className="inline-flex h-7 w-7 min-h-[32px] min-w-[32px] items-center justify-center rounded-full hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ml-1"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </Badge>
            <Badge
              variant="secondary"
              className="pl-3 pr-1 py-1.5 min-h-[36px] rounded-full flex items-center gap-1.5 text-sm"
              role="listitem"
            >
              <span>$$</span>
              <button
                type="button"
                aria-label="Try moderate price"
                onClick={() => handleSuggestion({ price: ["$$"], rating: undefined })}
                className="inline-flex h-7 w-7 min-h-[32px] min-w-[32px] items-center justify-center rounded-full hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ml-1"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={onClear}
              className="rounded-full min-h-[36px] h-9 px-4"
              aria-label="Clear all filters"
            >
              <X className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Clear filters
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button onClick={onClear} className="min-h-[44px] rounded-xl shadow-sm transition-colors duration-200">
              Clear Filters
            </Button>
            <Button
              variant="outline"
              onClick={() => handleSuggestion({ q: undefined, cuisine: undefined })}
              className="min-h-[44px] rounded-xl transition-colors duration-200"
            >
              Browse all
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Fallback recommendations */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
          <h4 className="text-lg font-semibold">You might like</h4>
          <span className="text-sm text-muted-foreground">— based on popular spots</span>
        </div>

        {isLoading ? (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            role="status"
            aria-label="Loading recommendations"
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
        ) : isError ? (
          <Card className="rounded-xl shadow-sm bg-background">
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground mb-3">Couldn&apos;t load recommendations.</p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="rounded-full">
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : fallback && fallback.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {fallback.slice(0, 6).map((restaurant) => (
              <div key={restaurant.id} className="transition-transform duration-200">
                <RestaurantCard
                  restaurant={restaurant as unknown as Restaurant}
                  viewMode={viewMode}

            
                  onClick={() => handleRestaurantClick(restaurant as unknown as Restaurant)}
                />
              </div>
            ))}
          </div>
        ) : (
          <Card className="rounded-xl shadow-sm bg-muted/20">
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">No recommendations available right now.</p>
              <Button variant="outline" size="sm" onClick={onClear} className="mt-3 rounded-full">
                Clear filters to browse all
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
