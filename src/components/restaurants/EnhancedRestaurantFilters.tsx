import { UnifiedFilters } from "@/components/restaurants/UnifiedFilters";
import { UnifiedFilters as UnifiedFiltersType } from "@/lib/restaurantUrl";
import { RestaurantFilters } from "@/api/restaurant/enhanced";

interface EnhancedRestaurantFiltersProps {
  filters: RestaurantFilters;
  onFiltersChange: (filters: RestaurantFilters) => void;
  onClearFilters: () => void;
}

/**
 * @deprecated — Use `UnifiedFilters` (`@/components/restaurants/UnifiedFilters`) directly.
 * This wrapper preserves legacy `RestaurantFilters` props by mapping to the canonical
 * `UnifiedFilters` schema and delegating to the single source of truth component.
 * Keeps existing imports working during migration; new code should import UnifiedFilters.
 */
export function EnhancedRestaurantFilters({
  filters,
  onFiltersChange,
  onClearFilters,
}: EnhancedRestaurantFiltersProps) {
  const unified: UnifiedFiltersType = {
    q: filters.search,
    cuisine: filters.cuisine?.map(c => c.toLowerCase()),
    price: filters.priceRange,
    rating: filters.minRating,
    city: filters.city?.toLowerCase(),
    features: filters.features?.map(f => f.toLowerCase()),
    sort: filters.sortBy as UnifiedFiltersType['sort'],
    favoritesOnly: filters.favoritesOnly,
  };

  const handleChange = (next: UnifiedFiltersType) => {
    const legacy: RestaurantFilters = {
      search: next.q,
      cuisine: next.cuisine,
      priceRange: next.price,
      minRating: next.rating,
      city: next.city,
      features: next.features,
      sortBy: next.sort as RestaurantFilters['sortBy'],
      favoritesOnly: next.favoritesOnly,
      favoriteIds: filters.favoriteIds,
      state: filters.state,
      maxPrice: filters.maxPrice,
      searchQuery: filters.searchQuery,
      sortDirection: filters.sortDirection,
    };
    onFiltersChange(legacy);
  };

  const handleClear = () => {
    onClearFilters();
  };

  return (
    <UnifiedFilters
      filters={unified}
      onFiltersChange={handleChange}
      onClearFilters={handleClear}
    />
  );
}

// Re-export canonical component for migration convenience
export { UnifiedFilters };
