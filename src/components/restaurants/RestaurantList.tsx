
import { Restaurant } from "@/api/types";
import { Skeleton } from "@/components/ui/skeleton";
import { RestaurantCard } from "@/components/RestaurantCard";
import { DiscoveryEmptyState } from "@/components/restaurants/DiscoveryEmptyState";
import type { UnifiedFilters } from "@/lib/restaurantUrl";
import { cn } from "@/lib/utils";

interface RestaurantListProps {
  isLoading: boolean;
  restaurants: Restaurant[];
  clearFilters: () => void;
  viewMode?: 'grid' | 'list';
  onRestaurantClick?: (restaurant: Restaurant) => void;
  filters?: UnifiedFilters;
  onApplySuggestion?: (patch: Partial<UnifiedFilters>) => void;
}

export function RestaurantList({
  isLoading,
  restaurants,
  clearFilters,
  viewMode = 'grid',
  onRestaurantClick,
  filters,
  onApplySuggestion
}: RestaurantListProps) {
  if (isLoading) {
    return (
      <div 
        className={cn(
          viewMode === 'grid' 
            ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            : "space-y-4"
        )}
        role="status"
        aria-label="Loading restaurants"
      >
        {[...Array(6)].map((_, i) => (
          <div 
            key={i} 
            className={cn(
              "bg-card rounded-xl overflow-hidden shadow-sm",
              viewMode === 'list' && "flex gap-4 p-4"
            )}
          >
            <Skeleton className={cn(
              viewMode === 'grid' ? "h-48 w-full" : "h-32 w-48 flex-shrink-0"
            )} />
            <div className={cn(
              viewMode === 'grid' ? "p-5 space-y-3" : "flex-1 space-y-2"
            )}>
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (restaurants.length === 0) {
    return (
      <DiscoveryEmptyState
        filters={filters}
        onClear={clearFilters}
        onApplySuggestion={onApplySuggestion}
        viewMode={viewMode as 'grid' | 'list'}
      />
    );
  }

  return (
    <div 
      className={cn(
        viewMode === 'grid' 
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          : "space-y-4"
      )}
      role="region"
      aria-label={`Restaurant results in ${viewMode} view`}
    >
      {restaurants.map((restaurant) => (
        restaurant ? (
          <RestaurantCard 
            key={restaurant.id}
            restaurant={restaurant} 
            viewMode={viewMode}
            onClick={() => onRestaurantClick?.(restaurant)}
          />
        ) : null
      ))}
    </div>
  );
}
