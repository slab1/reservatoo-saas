
import { supabase } from '@/integrations/supabase/client';
import { Restaurant } from '@/api/types';
import { RestaurantFilters, PaginatedRestaurantsResponse } from './enhanced';

// Cache for frequently accessed data
const cache = new Map<string, { data: any; timestamp: number; ttl: number }>();

const CACHE_TTL = {
  restaurants: 5 * 60 * 1000, // 5 minutes
  cuisines: 30 * 60 * 1000,   // 30 minutes
  cities: 30 * 60 * 1000,     // 30 minutes
};

function getCacheKey(prefix: string, params: any): string {
  return `${prefix}:${JSON.stringify(params)}`;
}

function setCache(key: string, data: any, ttl: number): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    ttl
  });
}

function getCache(key: string): any | null {
  const cached = cache.get(key);
  if (!cached) return null;
  
  if (Date.now() - cached.timestamp > cached.ttl) {
    cache.delete(key);
    return null;
  }
  
  return cached.data;
}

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
    const cacheKey = getCacheKey('restaurants', { page, limit, filters });
    const cached = getCache(cacheKey);
    
    if (cached) {
      console.log('Cache hit for restaurants:', cacheKey);
      return cached;
    }

    console.log('Cache miss for restaurants:', cacheKey);
    
    // Optimized query with proper indexing hints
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
        locations:restaurant_locations!inner (
          id,
          address,
          city,
          state,
          zip,
          phone,
          operating_hours
        )
      `, { count: 'exact' });

    // Apply filters with optimized indexing
    if (filters.search) {
      // Use trigram index for better search performance
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
    }

    if (filters.cuisine && filters.cuisine.length > 0) {
      query = query.in('cuisine', filters.cuisine);
    }

    if (filters.minRating) {
      query = query.gte('rating', filters.minRating);
    }

    if (filters.priceRange && filters.priceRange.length > 0) {
      query = query.in('price', filters.priceRange);
    }

    if (filters.city) {
      query = query.eq('restaurant_locations.city', filters.city);
    }

    if (filters.state) {
      query = query.eq('restaurant_locations.state', filters.state);
    }

    // Optimized pagination
    const offset = (page - 1) * limit;
    query = query
      .range(offset, offset + limit - 1)
      .order('rating', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching paginated restaurants:', error);
      throw error;
    }

    // Transform the data to match Restaurant type
    const transformedRestaurants = transformRestaurantData(data || []);

    const result = {
      restaurants: transformedRestaurants,
      totalCount: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
      currentPage: page,
      hasNextPage: page < Math.ceil((count || 0) / limit)
    };

    // Cache the result
    setCache(cacheKey, result, CACHE_TTL.restaurants);
    
    return result;
  },

  async getCuisineOptionsWithCache(): Promise<string[]> {
    const cacheKey = 'cuisines:all';
    const cached = getCache(cacheKey);
    
    if (cached) {
      console.log('Cache hit for cuisines');
      return cached;
    }

    console.log('Cache miss for cuisines');
    
    const { data, error } = await supabase
      .from('restaurants')
      .select('cuisine')
      .not('cuisine', 'is', null);

    if (error) {
      console.error('Error fetching cuisine options:', error);
      return [];
    }

    const cuisines = [...new Set(data?.map(r => r.cuisine).filter(Boolean))];
    const result = cuisines.sort();
    
    setCache(cacheKey, result, CACHE_TTL.cuisines);
    return result;
  },

  async getCityOptionsWithCache(): Promise<string[]> {
    const cacheKey = 'cities:all';
    const cached = getCache(cacheKey);
    
    if (cached) {
      console.log('Cache hit for cities');
      return cached;
    }

    console.log('Cache miss for cities');
    
    const { data, error } = await supabase
      .from('restaurant_locations')
      .select('city')
      .not('city', 'is', null);

    if (error) {
      console.error('Error fetching city options:', error);
      return [];
    }

    const cities = [...new Set(data?.map(l => l.city).filter(Boolean))];
    const result = cities.sort();
    
    setCache(cacheKey, result, CACHE_TTL.cities);
    return result;
  },

  // Clear cache when needed
  clearCache(): void {
    cache.clear();
    console.log('Cache cleared');
  },

  // Clear specific cache entries
  clearCacheByPrefix(prefix: string): void {
    for (const key of cache.keys()) {
      if (key.startsWith(prefix)) {
        cache.delete(key);
      }
    }
    console.log(`Cache cleared for prefix: ${prefix}`);
  }
};
