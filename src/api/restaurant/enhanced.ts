/**
 * @deprecated — canonical implementation is src/api/restaurant/optimized.ts
 * This module now re-exports the canonical types and delegates to optimizedRestaurantApi.
 * Kept for backward compat; new code should import from '@/api/restaurant/optimized'.
 */
import { optimizedRestaurantApi, type RestaurantFilters, type PaginatedRestaurantsResponse } from './optimized';

export type { RestaurantFilters, PaginatedRestaurantsResponse };

// Re-export canonical filter response for legacy consumers
export const enhancedRestaurantApi = {
  getPaginated(
    page: number = 1,
    limit: number = 12,
    filters: RestaurantFilters = {}
  ): Promise<PaginatedRestaurantsResponse> {
    return optimizedRestaurantApi.fetchRestaurantsFromDB(page, limit, filters);
  },

  searchWithAutocomplete(query: string, limit: number = 5): Promise<string[]> {
    return optimizedRestaurantApi.searchWithAutocomplete(query, limit);
  },

  getCuisineOptions(): Promise<string[]> {
    return optimizedRestaurantApi.getCuisineOptions();
  },

  getCityOptions(): Promise<string[]> {
    return optimizedRestaurantApi.getCityOptions();
  },

  /** Delegated to canonical getAvailableFilters */
  getAvailableFilters(): Promise<Awaited<ReturnType<typeof optimizedRestaurantApi.getAvailableFilters>>> {
    return optimizedRestaurantApi.getAvailableFilters();
  },

  /** Convenience wrappers for discovery pages — delegated */
  getTrending(limit: number = 10) {
    return optimizedRestaurantApi.getTrending(limit);
  },

  getNearby(latitude: number, longitude: number, radiusKm: number = 10, limit: number = 20) {
    return optimizedRestaurantApi.getNearby(latitude, longitude, radiusKm, limit);
  },
};

// Keep default alias for any legacy `enhancedRestaurantApi.getPaginated` callers
export default enhancedRestaurantApi;
