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
  sortBy?: 'rating' | 'price_asc' | 'price_desc' | 'newest';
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
```

```typescript
import { supabase } from '@/integrations/supabase/client';
import { Restaurant } from '@/api/types';
import { RestaurantFilters, PaginatedRestaurantsResponse } from './enhanced';
import { restaurantCache, cacheUtils } from '@/utils/advanced-cache';
import { errorTracker } from '@/utils/error-tracking';
import { performanceUtils } from '@/utils/performance';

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
      .range(offset, offset + limit - 1);
      
    // Sorting
    switch (filters.sortBy) {
      case 'price_asc':
        query = query.order('price', { ascending: true, nullsFirst: true }).order('rating', { ascending: false, nullsFirst: false });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false, nullsFirst: true }).order('rating', { ascending: false, nullsFirst: false });
        break;
      case 'newest':
        query = query.order('created_at', { ascending: false });
        break;
      case 'rating':
      default:
        query = query.order('rating', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false });
        break;
    }

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching paginated restaurants:', error);
      throw error;
    }

    // Transform the data to match Restaurant type
    const transformedRestaurants = transformRestaurantData(data || []);

    return {
      restaurants: transformedRestaurants,
      totalCount: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
      currentPage: page,
      hasNextPage: page < Math.ceil((count || 0) / limit)
    };
  },

  async getCuisineOptionsWithCache(): Promise<string[]> {
    const cacheKey = 'cuisines:all';
    
    try {
      return await restaurantCache.getOrSet(
        cacheKey,
        async () => {
          const { data, error } = await supabase
            .from('restaurants')
            .select('cuisine')
            .not('cuisine', 'is', null);

          if (error) {
            throw error;
          }

          const cuisines = [...new Set(data?.map(r => r.cuisine).filter(Boolean))];
          return cuisines.sort();
        },
        30 * 60 * 1000, // 30 minutes TTL
        ['cuisines', 'metadata']
      );
    } catch (error) {
      errorTracker.captureError(
        error instanceof Error ? error : new Error('Failed to fetch cuisines'),
        'error'
      );
      return [];
    }
  },

  async getCityOptionsWithCache(): Promise<string[]> {
    const cacheKey = 'cities:all';
    
    try {
      return await restaurantCache.getOrSet(
        cacheKey,
        async () => {
          const { data, error } = await supabase
            .from('restaurant_locations')
            .select('city')
            .not('city', 'is', null);

          if (error) {
            throw error;
          }

          const cities = [...new Set(data?.map(l => l.city).filter(Boolean))];
          return cities.sort();
        },
        30 * 60 * 1000, // 30 minutes TTL
        ['cities', 'locations', 'metadata']
      );
    } catch (error) {
      errorTracker.captureError(
        error instanceof Error ? error : new Error('Failed to fetch cities'),
        'error'
      );
      return [];
    }
  },

  // Invalidate cache when restaurants are updated
  invalidateRestaurantCache(restaurantId?: string): void {
    if (restaurantId) {
      restaurantCache.clearByTag(`restaurant-${restaurantId}`);
    } else {
      restaurantCache.clearByTag('restaurants');
    }
    
    // Also clear metadata caches
    restaurantCache.clearByTag('metadata');
  },

  // Performance monitoring
  async getPerformanceMetrics(): Promise<{
    cacheStats: any;
    avgResponseTime: number;
    errorRate: number;
  }> {
    const cacheStats = restaurantCache.getStats();
    const errorStats = errorTracker.getErrorStats();
    
    return {
      cacheStats,
      avgResponseTime: 0, // Would be calculated from actual metrics
      errorRate: errorStats.errorsByLevel.error / errorStats.totalErrors || 0,
    };
  },

  // Bulk operations for admin use
  async bulkUpdateRestaurants(updates: Array<{ id: string; data: Partial<Restaurant> }>): Promise<void> {
    try {
      for (const update of updates) {
        await supabase
          .from('restaurants')
          .update(update.data)
          .eq('id', update.id);
        
        // Invalidate cache for this restaurant
        this.invalidateRestaurantCache(update.id);
      }
    } catch (error) {
      errorTracker.captureError(
        error instanceof Error ? error : new Error('Bulk update failed'),
        'error',
        { updateCount: updates.length }
      );
      throw error;
    }
  },

  // Health check
  async healthCheck(): Promise<{ status: 'healthy' | 'degraded' | 'unhealthy'; details: any }> {
    try {
      const start = performance.now();
      
      const { data, error } = await supabase
        .from('restaurants')
        .select('id')
        .limit(1);
      
      const responseTime = performance.now() - start;
      
      if (error) {
        return {
          status: 'unhealthy',
          details: { error: error.message, responseTime }
        };
      }
      
      const status = responseTime > 1000 ? 'degraded' : 'healthy';
      
      return {
        status,
        details: {
          responseTime,
          cacheStats: restaurantCache.getStats(),
          errorStats: errorTracker.getErrorStats()
        }
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      };
    }
  }
};
```

```typescript
import { useState, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Search, Filter, X, MapPin, Star, DollarSign, ArrowDownUp } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { enhancedRestaurantApi, RestaurantFilters } from "@/api/restaurant/enhanced";
import { useDebounce } from "@/hooks/use-debounce";

interface EnhancedRestaurantFiltersProps {
  filters: RestaurantFilters;
  onFiltersChange: (filters: RestaurantFilters) => void;
  onClearFilters: () => void;
}

export function EnhancedRestaurantFilters({
  filters,
  onFiltersChange,
  onClearFilters
}: EnhancedRestaurantFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [searchValue, setSearchValue] = useState(filters.search || "");
  const [autocompleteResults, setAutocompleteResults] = useState<string[]>([]);
  const [showAutocomplete, setShowAutocomplete] = useState(false);

  const debouncedSearch = useDebounce(searchValue, 300);

  // Fetch filter options
  const { data: cuisineOptions = [] } = useQuery({
    queryKey: ["cuisine-options"],
    queryFn: enhancedRestaurantApi.getCuisineOptions,
  });

  const { data: cityOptions = [] } = useQuery({
    queryKey: ["city-options"],
    queryFn: enhancedRestaurantApi.getCityOptions,
  });

  // Handle search autocomplete
  useEffect(() => {
    if (debouncedSearch && debouncedSearch.length >= 2) {
      enhancedRestaurantApi.searchWithAutocomplete(debouncedSearch).then(results => {
        setAutocompleteResults(results);
        setShowAutocomplete(results.length > 0);
      });
    } else {
      setAutocompleteResults([]);
      setShowAutocomplete(false);
    }
  }, [debouncedSearch]);

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    onFiltersChange({ ...filters, search: value });
  };

  const handleCuisineToggle = (cuisine: string) => {
    const currentCuisines = filters.cuisine || [];
    const newCuisines = currentCuisines.includes(cuisine)
      ? currentCuisines.filter(c => c !== cuisine)
      : [...currentCuisines, cuisine];
    
    onFiltersChange({ ...filters, cuisine: newCuisines });
  };

  const handlePriceRangeToggle = (price: string) => {
    const currentPrices = filters.priceRange || [];
    const newPrices = currentPrices.includes(price)
      ? currentPrices.filter(p => p !== price)
      : [...currentPrices, price];
    
    onFiltersChange({ ...filters, priceRange: newPrices });
  };

  const handleRatingChange = (rating: number[]) => {
    onFiltersChange({ ...filters, minRating: rating[0] });
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.search) count++;
    if (filters.cuisine?.length) count += filters.cuisine.length;
    if (filters.priceRange?.length) count += filters.priceRange.length;
    if (filters.minRating && filters.minRating > 0) count++;
    if (filters.city) count++;
    if (filters.state) count++;
    return count;
  }, [filters]);

  const priceRanges = [
    { value: "$", label: "$ - Budget" },
    { value: "$$", label: "$$ - Moderate" },
    { value: "$$$", label: "$$$ - Upscale" },
    { value: "$$$$", label: "$$$$ - Fine Dining" }
  ];

  return (
    <Card className="p-6 mb-6">
      <div className="space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search restaurants, cuisines, or dishes..."
              value={searchValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-10"
              onFocus={() => setShowAutocomplete(autocompleteResults.length > 0)}
              onBlur={() => setTimeout(() => setShowAutocomplete(false), 200)}
            />
          </div>

          {/* Autocomplete Dropdown */}
          {showAutocomplete && (
            <Card className="absolute z-10 w-full mt-1 p-2 max-h-48 overflow-y-auto">
              {autocompleteResults.map((result, index) => (
                <Button
                  key={index}
                  variant="ghost"
                  className="w-full justify-start text-left h-auto p-2"
                  onClick={() => {
                    setSearchValue(result);
                    handleSearchChange(result);
                    setShowAutocomplete(false);
                  }}
                >
                  <Search className="h-3 w-3 mr-2 text-muted-foreground" />
                  {result}
                </Button>
              ))}
            </Card>
          )}
        </div>

        {/* Quick Filters Row */}
        <div className="flex flex-wrap gap-2 items-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
            {activeFiltersCount > 0 && (
              <Badge variant="secondary" className="ml-1">
                {activeFiltersCount}
              </Badge>
            )}
          </Button>

          {/* Active Filter Badges */}
          {filters.cuisine?.map(cuisine => (
            <Badge key={cuisine} variant="secondary" className="flex items-center gap-1">
              {cuisine}
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => handleCuisineToggle(cuisine)}
              />
            </Badge>
          ))}

          {filters.priceRange?.map(price => (
            <Badge key={price} variant="secondary" className="flex items-center gap-1">
              {price}
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => handlePriceRangeToggle(price)}
              />
            </Badge>
          ))}

          {activeFiltersCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="text-muted-foreground"
            >
              Clear all
            </Button>
          )}
        </div>

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-4 border-t">
            {/* Cuisine Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Search className="h-4 w-4" />
                Cuisine Type
              </label>
              <div className="max-h-32 overflow-y-auto space-y-1">
                {cuisineOptions.map(cuisine => (
                  <div key={cuisine} className="flex items-center space-x-2">
                    <Checkbox
                      id={cuisine}
                      checked={filters.cuisine?.includes(cuisine) || false}
                      onCheckedChange={() => handleCuisineToggle(cuisine)}
                    />
                    <label htmlFor={cuisine} className="text-sm cursor-pointer">
                      {cuisine}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Price Range
              </label>
              <div className="space-y-1">
                {priceRanges.map(({ value, label }) => (
                  <div key={value} className="flex items-center space-x-2">
                    <Checkbox
                      id={value}
                      checked={filters.priceRange?.includes(value) || false}
                      onCheckedChange={() => handlePriceRangeToggle(value)}
                    />
                    <label htmlFor={value} className="text-sm cursor-pointer">
                      {label}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Rating Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Star className="h-4 w-4" />
                Minimum Rating: {filters.minRating || 0}★
              </label>
              <Slider
                value={[filters.minRating || 0]}
                onValueChange={handleRatingChange}
                max={5}
                min={0}
                step={0.5}
                className="w-full"
              />
            </div>

            {/* Location Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                City
              </label>
              <Select
                value={filters.city || ""}
                onValueChange={(value) => onFiltersChange({ ...filters, city: value || undefined })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select city" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Cities</SelectItem>
                  {cityOptions.map(city => (
                    <SelectItem key={city} value={city}>
                      {city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Sort By Filter */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <ArrowDownUp className="h-4 w-4" />
                Sort By
              </label>
              <Select
                value={filters.sortBy || "rating"}
                onValueChange={(value) => onFiltersChange({ ...filters, sortBy: value as RestaurantFilters['sortBy'] })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Default" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating">Best Rating</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  <SelectItem value="newest">Newest</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
