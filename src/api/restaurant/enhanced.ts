
import { supabase } from '@/integrations/supabase/client';
import { Restaurant, RestaurantLocation } from '@/api/types';
import { errorTracker } from '@/utils/error-tracking';

export interface RestaurantFilters {
  search?: string;
  cuisine?: string[];
  minRating?: number;
  priceRange?: string[];
  city?: string;
  state?: string;
}

export interface PaginatedRestaurantsResponse {
  restaurants: Restaurant[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  hasNextPage: boolean;
}

export const enhancedRestaurantApi = {
  async getPaginated(
    page: number = 1,
    limit: number = 12,
    filters: RestaurantFilters = {}
  ): Promise<PaginatedRestaurantsResponse> {
    let query = supabase
      .from('restaurants')
      .select(`
        *,
        locations:restaurant_locations!inner (
          id,
          restaurant_id,
          address,
          city,
          state,
          zip,
          phone,
          email,
          operating_hours,
          created_at,
          updated_at,
          deleted_at
        )
      `, { count: 'exact' });

    // Apply filters
    if (filters.search) {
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

    // Add pagination
    const offset = (page - 1) * limit;
    query = query.range(offset, offset + limit - 1);

    // Order by rating and created date
    query = query.order('rating', { ascending: false, nullsFirst: false })
                 .order('created_at', { ascending: false });

    const { data, error, count } = await query;

    if (error) {
      errorTracker.captureError(error, 'error', {
        context: 'get_paginated_restaurants',
        page,
        limit,
        filters
      });
      throw error;
    }

    // Transform the data to ensure correct typing
    const transformedData: Restaurant[] = (data || []).map(item => ({
      ...item,
      locations: (item.locations as any[]).map(loc => ({
        ...loc,
        operating_hours: loc.operating_hours,
      } as RestaurantLocation))
    }));

    const totalCount = count || 0;
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;

    return {
      restaurants: transformedData,
      totalCount,
      totalPages,
      currentPage: page,
      hasNextPage
    };
  },

  async searchWithAutocomplete(query: string, limit: number = 5): Promise<string[]> {
    if (!query || query.length < 2) return [];

    const { data, error } = await supabase
      .from('restaurants')
      .select('name')
      .ilike('name', `%${query}%`)
      .limit(limit);

    if (error) {
      errorTracker.captureError(error, 'error', {
        context: 'search_autocomplete',
        query
      });
      return [];
    }

    return data?.map(r => r.name) || [];
  },

  async getCuisineOptions(): Promise<string[]> {
    const { data, error } = await supabase
      .from('restaurants')
      .select('cuisine')
      .not('cuisine', 'is', null);

    if (error) {
      errorTracker.captureError(error, 'error', {
        context: 'get_cuisine_options'
      });
      return [];
    }

    const cuisines = [...new Set(data?.map(r => r.cuisine).filter(Boolean))];
    return cuisines.sort();
  },

  async getCityOptions(): Promise<string[]> {
    const { data, error } = await supabase
      .from('restaurant_locations')
      .select('city')
      .not('city', 'is', null);

    if (error) {
      errorTracker.captureError(error, 'error', {
        context: 'get_city_options'
      });
      return [];
    }

    const cities = [...new Set(data?.map(l => l.city).filter(Boolean))];
    return cities.sort();
  }
};
