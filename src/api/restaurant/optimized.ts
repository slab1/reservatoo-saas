
import { supabase } from '@/integrations/supabase/client';
import { Restaurant } from '@/api/types';
import { RestaurantFilters, PaginatedRestaurantsResponse } from './enhanced';
import { restaurantCache, cacheUtils } from '@/utils/advanced-cache-manager';
import { errorTracker } from '@/utils/error-tracking';
import { performanceUtils } from '@/utils/performance';
import { tableApi } from '@/api/table';
import { format } from 'date-fns';

// Transform Supabase data to Restaurant type
function transformRestaurantData(rawData: any[]): Restaurant[] {
  return rawData.map(item => ({
    id: item.id,
    name: item.name,
    description: item.description,
    cuisine: item.cuisine,
    rating: item.rating,
    price: item.price,
    image_url: item.image_url,
    features: item.features,
    opening_hours: item.opening_hours || {},
    created_at: item.created_at,
    updated_at: item.updated_at || item.created_at,
    admin_id: item.admin_id || '',
    locations: item.locations || []
  }));
}

export const optimizedRestaurantApi = {
  async getPaginatedWithCache(
    page: number = 1,
    limit: number = 12,
    filters: RestaurantFilters = {}
  ): Promise<PaginatedRestaurantsResponse> {
    const cacheKey = cacheUtils.generateKey('restaurants', { page, limit, filters });
    
    try {
      return await restaurantCache.getOrSet(
        cacheKey,
        async () => {
          return await performanceUtils.measureApiCall(
            () => this.fetchRestaurantsFromDB(page, limit, filters),
            'restaurants-db-fetch'
          );
        },
        5 * 60 * 1000, // 5 minutes TTL
        ['restaurants', `page-${page}`, ...(filters.cuisine || []), filters.city || 'all-cities']
      );
    } catch (error) {
      errorTracker.captureError(
        error instanceof Error ? error : new Error('Failed to fetch restaurants'),
        'error',
        { page, limit, filters, cacheKey }
      );
      throw error;
    }
  },

  async fetchRestaurantsFromDB(
    page: number,
    limit: number,
    filters: RestaurantFilters
  ): Promise<PaginatedRestaurantsResponse> {
    // Optimized query - restaurant_locations uses JSONB for address
    let query = supabase
      .from('restaurants')
      .select(`
        id,
        name,
        description,
        cuisine,
        rating,
        price,
        image_url,
        features,
        opening_hours,
        created_at,
        updated_at,
        admin_id,
        locations:restaurant_locations!restaurant_locations_restaurant_id_fkey (
          id,
          address,
          contact_info,
          coordinates,
          is_primary,
          timezone,
          created_at
        )
      `, { count: 'exact' });

    // Apply filters with optimized indexing
    if (filters.favoriteIds) {
      if (filters.favoriteIds.length === 0) {
        // User wants to filter by favorites, but has none. Return empty.
        return {
          restaurants: [],
          totalCount: 0,
          totalPages: 1,
          currentPage: page,
          hasNextPage: false,
        };
      }
      query = query.in('id', filters.favoriteIds);
    }

    if (filters.cuisine) {
      query = query.in('cuisine', filters.cuisine);
    }

    if (filters.city) {
      query = query.or(`locations.address.city.eq.${filters.city},locations.address.ilike.%${filters.city}%`);
    }

    if (filters.minRating) {
      query = query.gte('rating', filters.minRating);
    }

    if (filters.maxPrice) {
      query = query.lte('price', filters.maxPrice);
    }

    if (filters.searchQuery) {
      query = query.or(`name.ilike.%${filters.searchQuery}%,description.ilike.%${filters.searchQuery}%`);
    }

    if (filters.features) {
      for (const feature of filters.features) {
        query = query.contains('features', [feature]);
      }
    }

    const offset = (page - 1) * limit;
    query = query.range(offset, offset + limit - 1);

    // Apply sorting
    if (filters.sortBy) {
      const sortField = filters.sortBy === 'rating' ? 'rating' : 'created_at';
      const sortDirection = filters.sortDirection || 'asc';
      query = query.order(sortField, { ascending: sortDirection === 'asc' });
    } else {
      // Default sorting
      query = query.order('rating', { ascending: false });
    }

    const { data, count, error } = await query;

    if (error) {
      errorTracker.captureError(error, 'error', {
        context: 'fetchRestaurantsFromDB',
        page,
        limit,
        filters
      });
      throw error;
    }

    return {
      restaurants: transformRestaurantData(data || []),
      totalCount: count || 0,
      totalPages: count ? Math.ceil(count / limit) : 1,
      hasNextPage: count ? page * limit < count : false,
      currentPage: page,
    };
  },

  async getByIdWithCache(restaurantId: string): Promise<Restaurant | null> {
    const cacheKey = cacheUtils.generateKey('restaurant', restaurantId);
    
    try {
      return await restaurantCache.getOrSet(
        cacheKey,
        async () => {
          return await performanceUtils.measureApiCall(
            () => this.fetchRestaurantById(restaurantId),
            'restaurant-by-id-fetch'
          );
        },
        10 * 60 * 1000, // 10 minutes TTL
        [`restaurant-${restaurantId}`]
      );
    } catch (error) {
      errorTracker.captureError(
        error instanceof Error ? error : new Error('Failed to fetch restaurant'),
        'error',
        { restaurantId, cacheKey }
      );
      throw error;
    }
  },

  async fetchRestaurantById(restaurantId: string): Promise<Restaurant | null> {
    const { data, error } = await supabase
      .from('restaurants')
      .select(`
        id,
        name,
        description,
        cuisine,
        rating,
        price,
        image_url,
        features,
        opening_hours,
        created_at,
        updated_at,
        admin_id,
        locations:restaurant_locations!restaurant_locations_restaurant_id_fkey (
          id,
          address,
          contact_info,
          coordinates,
          is_primary,
          timezone,
          created_at
        )
      `)
      .eq('id', restaurantId)
      .single();

    if (error) {
      errorTracker.captureError(error, 'error', {
        context: 'fetchRestaurantById',
        restaurantId
      });
      throw error;
    }

    if (!data) return null;
    return transformRestaurantData([data])[0];
  },

  /**
   * Lightweight availability probe used by restaurant cards.
   * Returns a few upcoming slots for today (never throws).
   */
  async checkAvailability(
    locationId: string,
    partySize: number = 2
  ): Promise<{
    availableNow: boolean;
    availableTimes: string[];
    nextAvailableSlot: string | null;
  }> {
    const empty = { availableNow: false, availableTimes: [], nextAvailableSlot: null };
    try {
      const date = format(new Date(), 'yyyy-MM-dd');
      const candidateTimes = ['18:00', '19:00', '20:00', '21:00'];
      const available: string[] = [];

      for (const time of candidateTimes) {
        const tables = await tableApi.getAvailableTables(locationId, date, time, partySize);
        if (Array.isArray(tables) && tables.length > 0) available.push(time);
      }

      if (available.length === 0) return empty;
      return {
        availableNow: false,
        availableTimes: available,
        nextAvailableSlot: available[0],
      };
    } catch {
      return empty;
    }
  },

  clearRestaurantCache(restaurantId?: string): void {
    if (restaurantId) {
      restaurantCache.clearByTag(`restaurant-${restaurantId}`);
    } else {
      restaurantCache.clearByTag('restaurants');
      restaurantCache.clearByTag('restaurant-');
    }
  },

  clearMetadataCache(): void {
    restaurantCache.clearByTag('metadata');
  },

  getCacheStats() {
    return {
      stats: restaurantCache.getStats(),
      size: restaurantCache.getStats().size,
      hitRate: restaurantCache.getStats().hitRate,
    };
  },
};

export default optimizedRestaurantApi;
