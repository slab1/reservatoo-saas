/**
 * @deprecated — legacy search API. Canonical discovery layer is
 * `src/api/restaurant/optimized.ts` (`optimizedRestaurantApi`).
 *
 * This file is now a thin compatibility wrapper that delegates to
 * `optimizedRestaurantApi`. Do not add new logic here — extend the
 * canonical optimized layer instead.
 *
 * Removal plan: designer lane will migrate components (AdvancedSearch,
 * UnifiedFilters, RestaurantSelectorDialog, RestaurantComparison) to
 * `optimizedRestaurantApi` / `enhancedRestaurantApi` and then delete this file.
 */
import { optimizedRestaurantApi, type ComparisonData as CanonicalComparisonData } from '@/api/restaurant/optimized';
import { Restaurant } from '@/api/types';

// Keep legacy interfaces for existing consumers — map 1:1 to canonical where possible.
export interface SearchFilters {
  query?: string;
  cuisine?: string[];
  priceRange?: string[];
  rating?: number;
  location?: string;
  distance?: number;
  latitude?: number;
  longitude?: number;
  features?: string[];
  sortBy?: 'rating' | 'price' | 'distance' | 'name' | 'reviews';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface SearchResult {
  restaurants: Restaurant[];
  total: number;
  filters: {
    availableCuisines: string[];
    availablePriceRanges: string[];
    availableFeatures: string[];
    totalResults: number;
  };
}

export type ComparisonData = CanonicalComparisonData;

function warnDeprecated(method: string) {
  if (typeof console !== 'undefined' && console.warn) {
    console.warn(`[deprecated] restaurantSearchApi.${method} — use optimizedRestaurantApi instead (src/api/restaurant/optimized.ts)`);
  }
}

function toCanonicalFilters(filters: SearchFilters): import('@/api/restaurant/optimized').RestaurantFilters {
  return {
    search: filters.query,
    searchQuery: filters.query,
    q: filters.query,
    query: filters.query,
    cuisine: filters.cuisine,
    priceRange: filters.priceRange,
    price: filters.priceRange,
    rating: filters.rating,
    minRating: filters.rating,
    location: filters.location as any, // legacy location maps to city in canonical
    city: filters.location,
    features: filters.features,
    sortBy: filters.sortBy as any,
    sortDirection: filters.sortOrder,
    lat: filters.latitude,
    lng: filters.longitude,
    latitude: filters.latitude,
    longitude: filters.longitude,
    radius: filters.distance,
    distance: filters.distance,
    limit: filters.limit,
    offset: filters.offset,
  } as any;
}

export const restaurantSearchApi = {
  // Enhanced search with multiple filters — delegates to canonical fetchRestaurantsFromDB
  search: async (filters: SearchFilters): Promise<SearchResult> => {
    warnDeprecated('search');
    const canonical = toCanonicalFilters(filters);
    // Derive page/limit from offset/limit legacy pagination
    const limit = filters.limit ?? 20;
    const offset = filters.offset ?? 0;
    const page = offset ? Math.floor(offset / limit) + 1 : 1;
    try {
      const result = await optimizedRestaurantApi.fetchRestaurantsFromDB(page, limit, canonical);
      const avail = await optimizedRestaurantApi.getAvailableFilters();
      return {
        restaurants: result.restaurants,
        total: result.totalCount,
        filters: {
          availableCuisines: avail.availableCuisines,
          availablePriceRanges: avail.availablePriceRanges,
          availableFeatures: avail.availableFeatures,
          totalResults: result.totalCount,
        },
      };
    } catch (e) {
      const avail = await optimizedRestaurantApi.getAvailableFilters().catch(() => ({
        availableCuisines: [] as string[],
        availablePriceRanges: [] as string[],
        availableFeatures: [] as string[],
        totalResults: 0,
      }));
      return {
        restaurants: [],
        total: 0,
        filters: {
          availableCuisines: avail.availableCuisines,
          availablePriceRanges: avail.availablePriceRanges,
          availableFeatures: avail.availableFeatures,
          totalResults: 0,
        },
      };
    }
  },

  getAvailableFilters: async (): Promise<SearchResult['filters']> => {
    warnDeprecated('getAvailableFilters');
    const avail = await optimizedRestaurantApi.getAvailableFilters();
    return {
      availableCuisines: [...avail.availableCuisines].sort(),
      availablePriceRanges: [...avail.availablePriceRanges].sort(),
      availableFeatures: [...avail.availableFeatures].sort(),
      totalResults: avail.totalResults,
    };
  },

  advancedSearch: async (query: string, filters: SearchFilters): Promise<SearchResult> => {
    warnDeprecated('advancedSearch');
    const canonical = toCanonicalFilters({ ...filters, query });
    const result = await optimizedRestaurantApi.advancedSearch(query, canonical);
    return {
      restaurants: result.restaurants as unknown as Restaurant[],
      total: result.total,
      filters: result.filters,
    };
  },

  compareRestaurants: async (restaurantIds: string[]): Promise<ComparisonData[]> => {
    warnDeprecated('compareRestaurants');
    return optimizedRestaurantApi.compareRestaurants(restaurantIds);
  },

  getTrending: async (limit: number = 10): Promise<Restaurant[]> => {
    warnDeprecated('getTrending');
    return optimizedRestaurantApi.getTrending(limit);
  },

  getNearby: async (
    latitude: number,
    longitude: number,
    radiusKm: number = 10,
    limit: number = 20
  ): Promise<Restaurant[]> => {
    warnDeprecated('getNearby');
    return optimizedRestaurantApi.getNearby(latitude, longitude, radiusKm, limit);
  },
};

export default restaurantSearchApi;
