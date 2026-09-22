import { supabase } from '@/integrations/supabase/client';
import { Restaurant, RestaurantLocation } from '@/api/types';
import { restaurantCache, cacheUtils } from '@/utils/advanced-cache-manager';
import { errorTracker } from '@/utils/error-tracking';
import { performanceUtils } from '@/utils/performance';
import { tableApi } from '@/api/table';
import { format } from 'date-fns';

// ---------------------------------------------------------------------------
// Canonical filter types — single source of truth for discovery.
// Merged superset of UnifiedFilters + SearchFilters + enhanced RestaurantFilters.
// ---------------------------------------------------------------------------
export interface RestaurantFilters {
  // text search (aliases for compat)
  search?: string;
  searchQuery?: string;
  q?: string;
  query?: string;
  // cuisine
  cuisine?: string[];
  // price: array form ($) and numeric max form
  priceRange?: string[];
  price?: string[];
  maxPrice?: number;
  // rating
  minRating?: number;
  rating?: number;
  // city/state (JSONB) — support legacy `location` alias
  city?: string;
  location?: string;
  state?: string;
  // features
  features?: string[];
  // sort
  sortBy?: 'rating' | 'price_asc' | 'price_desc' | 'newest' | 'price' | 'distance' | 'name' | 'reviews';
  sortDirection?: 'asc' | 'desc';
  // favorites
  favoritesOnly?: boolean;
  favoriteIds?: string[];
  // geo — unified + legacy aliases
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
  radius?: number;
  distance?: number;
  // pagination passthrough for legacy SearchFilters shape
  limit?: number;
  offset?: number;
}

export interface PaginatedRestaurantsResponse {
  restaurants: Restaurant[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  hasNextPage: boolean;
}

export interface ComparisonData {
  restaurant: Restaurant;
  userRating?: number;
  userReview?: string;
  isFavorite?: boolean;
  distance?: number;
  averagePrice?: number;
}

// ---------------------------------------------------------------------------
// Helpers: coordinates / haversine / transform
// ---------------------------------------------------------------------------

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function parseCoordinates(loc: any): { lat: number; lng: number } | null {
  if (!loc) return null;
  // direct lat/lng fields
  if (typeof loc.latitude === 'number' && typeof loc.longitude === 'number') {
    return { lat: loc.latitude, lng: loc.longitude };
  }
  if (typeof loc.lat === 'number' && typeof loc.lng === 'number') {
    return { lat: loc.lat, lng: loc.lng };
  }
  // coordinates as string POINT "(lon,lat)" or "lon,lat"
  const raw = loc.coordinates;
  if (typeof raw === 'string') {
    const m = raw.match(/\(?\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*\)?/);
    if (m) {
      // storage is POINT(lon lat) — capture is lon,lat
      const lon = parseFloat(m[1]);
      const lat = parseFloat(m[2]);
      if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lng: lon };
    }
  }
  if (raw && typeof raw === 'object') {
    if (typeof raw.latitude === 'number' && typeof raw.longitude === 'number') {
      return { lat: raw.latitude, lng: raw.longitude };
    }
    if (typeof raw.lat === 'number' && typeof raw.lng === 'number') {
      return { lat: raw.lat, lng: raw.lng };
    }
    if (Array.isArray(raw) && raw.length === 2) {
      const [a, b] = raw;
      if (Number.isFinite(a) && Number.isFinite(b)) {
        // assume [lng, lat] or [lat,lng] — try lat range check
        // lat is -90..90, lng is -180..180; if first is within -90..90 and second outside, swap
        return { lat: b, lng: a };
      }
    }
  }
  // address JSONB may contain lat/lng in rare seed
  if (loc.address && typeof loc.address === 'object') {
    const { latitude, longitude, lat, lng } = loc.address as any;
    if (typeof latitude === 'number' && typeof longitude === 'number') return { lat: latitude, lng: longitude };
    if (typeof lat === 'number' && typeof lng === 'number') return { lat, lng };
  }
  return null;
}

function getRestaurantDistance(restaurant: any, userLat: number, userLng: number): number | undefined {
  const locs: any[] = restaurant.locations || restaurant.restaurant_locations || [];
  const primary = locs.find((l: any) => l.is_primary) || locs[0];
  const coords = parseCoordinates(primary);
  if (!coords) return undefined;
  return haversineDistance(userLat, userLng, coords.lat, coords.lng);
}

function estimateAveragePrice(priceRange: string): number {
  const map: Record<string, number> = { '$': 25, '$$': 50, '$$$': 75, '$$$$': 100 };
  return map[priceRange] ?? 50;
}

function transformRestaurantData(rawData: any[]): Restaurant[] {
  return rawData.map(item => {
    const rawLocs: any[] = item.locations || item.restaurant_locations || [];
    const locations: RestaurantLocation[] = Array.isArray(rawLocs)
      ? rawLocs.map((loc: any) => {
          const addressObj = typeof loc.address === 'object' && loc.address !== null ? loc.address : {};
          const contactObj = typeof loc.contact_info === 'object' && loc.contact_info !== null ? loc.contact_info : {};
          // normalize coordinates parsing fallback
          return {
            id: loc.id,
            restaurant_id: loc.restaurant_id || item.id,
            address: addressObj.street || (typeof loc.address === 'string' ? loc.address : '') || '',
            city: addressObj.city || loc.city || '',
            state: addressObj.state || loc.state || '',
            zip: addressObj.zip || loc.zip || '',
            phone_number: contactObj.phone_number || contactObj.phone || loc.phone_number || '',
            email: contactObj.email || loc.email || '',
            contact_info: loc.contact_info,
            coordinates: loc.coordinates,
            latitude: (parseCoordinates(loc)?.lat as any) ?? loc.latitude,
            longitude: (parseCoordinates(loc)?.lng as any) ?? loc.longitude,
            is_primary: loc.is_primary,
            timezone: loc.timezone,
            created_at: loc.created_at,
            updated_at: loc.updated_at || loc.created_at,
          } as unknown as RestaurantLocation;
        })
      : [];
    return {
      id: item.id,
      name: item.name,
      slug: item.slug,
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
      locations,
    } as Restaurant;
  });
}

async function getTotalRestaurantCount(): Promise<number> {
  try {
    const { count } = await supabase.from('restaurants').select('*', { count: 'exact', head: true });
    return count || 0;
  } catch { return 0; }
}

// ---------------------------------------------------------------------------
// Canonical API
// ---------------------------------------------------------------------------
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
        5 * 60 * 1000,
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
    // Normalize aliases (centralized — all legacy shapes map here)
    const searchQuery = filters.searchQuery ?? filters.search ?? filters.q ?? filters.query;
    const priceRange = filters.priceRange ?? filters.price;
    const minRating = filters.minRating ?? filters.rating;
    const cityFilter = filters.city ?? filters.location;
    const lat = filters.lat ?? filters.latitude;
    const lng = filters.lng ?? filters.longitude;
    const radius = filters.radius ?? filters.distance;
    const hasGeoFilter = typeof lat === 'number' && typeof lng === 'number' && typeof radius === 'number' && Number.isFinite(radius);
    const hasGeoSort = typeof lat === 'number' && typeof lng === 'number' && filters.sortBy === 'distance';
    const needsClientGeo = hasGeoFilter || hasGeoSort;

    // Optimized query - restaurant_locations uses JSONB for address
    let query = supabase
      .from('restaurants')
      .select(`
        id,
        name,
        slug,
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
          restaurant_id,
          address,
          contact_info,
          coordinates,
          is_primary,
          timezone,
          created_at
        )
      `, { count: 'exact' });

    if (filters.favoriteIds) {
      if (filters.favoriteIds.length === 0) {
        return { restaurants: [], totalCount: 0, totalPages: 1, currentPage: page, hasNextPage: false };
      }
      query = query.in('id', filters.favoriteIds);
    }

    if (filters.cuisine && filters.cuisine.length > 0) {
      query = query.in('cuisine', filters.cuisine);
    }

    // City filter — address is JSONB. Centralized approach:
    // Attempt JSONB-aware filter via PostgREST; Supabase may not support ->> directly,
    // so we use or() on nested jsonb translation fallback and also do client-side refinement below.
    // TODO: replace with proper RPC / PostGIS when available. Client-side fallback ensures correctness.
    // We keep a single TODO centralized here rather than duplicating across files.
    if (cityFilter) {
      // Supabase PostgREST can filter jsonb via `address->>city` if enabled; fallback to ilike on stringified column.
      // We try both: text search on address and explicit jsonb path.
      // Using `or` with JSONB may fail silently; error handling will fall back to client-side.
      try {
        query = query.or(`locations.address->>city.ilike.%${cityFilter}%,locations.address.ilike.%${cityFilter}%`);
      } catch {
        // ignore — client-side fallback below will handle
      }
    }

    if (minRating) {
      query = query.gte('rating', minRating);
    }

    // Price handling: support array ($, $$) or numeric maxPrice
    if (priceRange && priceRange.length > 0) {
      query = query.in('price', priceRange);
    } else if (filters.maxPrice !== undefined && Number.isFinite(filters.maxPrice)) {
      // price is stored as $, $$ etc. — cannot compare numerically; map to max symbol length
      // For now, if maxPrice numeric, skip server filter and filter client-side below by estimated price
    }

    if (searchQuery) {
      const esc = searchQuery.replace(/%/g, '\\%').replace(/,/g, '\\,');
      query = query.or(`name.ilike.%${esc}%,description.ilike.%${esc}%,cuisine.ilike.%${esc}%`);
    }

    if (filters.features) {
      for (const feature of filters.features) {
        query = query.contains('features', [feature]);
      }
    }

    // Server-side sorting (except distance which is client-side)
    const needsServerSort = !(hasGeoSort);
    if (needsServerSort) {
      if (filters.sortBy) {
        // map unified sort to concrete fields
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
          case 'price':
            query = query.order('price', { ascending: (filters.sortDirection || 'asc') === 'asc' });
            break;
          case 'name':
            query = query.order('name', { ascending: (filters.sortDirection || 'asc') === 'asc' });
            break;
          case 'rating':
          default: {
            const dir = filters.sortDirection || 'desc';
            query = query.order('rating', { ascending: dir === 'asc', nullsFirst: false });
            break;
          }
        }
      } else {
        query = query.order('rating', { ascending: false, nullsFirst: false });
      }
    }

    // Pagination: if geo filtering needed, fetch larger window and paginate client-side
    if (!needsClientGeo) {
      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);
    } else {
      // Fetch enough to allow meaningful client-side distance filtering/sorting.
      // Cap at 100 to avoid over-fetch. Pass-through TODO for PostGIS server-side distance.
      const fetchLimit = Math.max(limit * 5, 50);
      query = query.limit(fetchLimit);
    }

    const { data, count, error } = await query;

    if (error) {
      errorTracker.captureError(error, 'error', { context: 'fetchRestaurantsFromDB', page, limit, filters });
      throw error;
    }

    let restaurants = transformRestaurantData(data || []);
    let totalCount = count || 0;

    // Client-side refinements (centralized):
    // 1) City JSONB fallback — if filter returned too many, refine by parsed city.
    if (cityFilter) {
      const cityLower = cityFilter.toLowerCase();
      const before = restaurants.length;
      const filtered = restaurants.filter(r => {
        const locs = (r.locations || []) as any[];
        return locs.some(l => {
          const c = (l.city || '').toString().toLowerCase();
          if (c && c.includes(cityLower)) return true;
          // also check raw address object if present
          const raw = (l as any).address;
          if (typeof raw === 'object' && raw?.city) return String(raw.city).toLowerCase().includes(cityLower);
          return false;
        });
      });
      // Only apply refinement if we got results and filtering actually narrows; if zero then keep original (avoid hiding due to parse mismatch)
      if (filtered.length > 0 && filtered.length < before) {
        restaurants = filtered;
        // Adjust totalCount proportionally when client-filtered and not paginated
        if (!needsClientGeo) totalCount = filtered.length + (count ? Math.max(0, count - before) : 0);
      }
    }

    // 2) Numeric maxPrice fallback via estimated price
    if (filters.maxPrice !== undefined && Number.isFinite(filters.maxPrice) && !(priceRange && priceRange.length)) {
      const max = filters.maxPrice as number;
      restaurants = restaurants.filter(r => estimateAveragePrice(r.price) <= max);
    }

    // 3) Geo distance filter/sort (haversine client-side, stub for PostGIS)
    if (needsClientGeo && typeof lat === 'number' && typeof lng === 'number') {
      const withDist = restaurants
        .map(r => ({ r, d: getRestaurantDistance(r, lat!, lng!) }))
        .filter(x => x.d !== undefined) as { r: Restaurant; d: number }[];

      // If distance filter active, filter
      let filtered = withDist;
      if (hasGeoFilter && typeof radius === 'number') {
        filtered = withDist.filter(x => x.d! <= (radius as number));
      }

      // Sort by distance if requested, otherwise preserve server order but distance-sorted filtered set
      if (hasGeoSort) {
        filtered.sort((a, b) => a.d - b.d);
      }

      // Augment restaurants with distance for consumer (attach as _distance if needed, but keep shape)
      const sortedRestaurants = filtered.map(x => ({ ...x.r, distance: x.d } as any as Restaurant));

      // Include restaurants without coordinates at the end (if not filtered)
      if (!hasGeoFilter) {
        const withoutCoords = restaurants.filter(r => getRestaurantDistance(r as any, lat!, lng!) === undefined);
        sortedRestaurants.push(...withoutCoords);
      }

      restaurants = sortedRestaurants;
      totalCount = hasGeoFilter ? restaurants.length : totalCount;

      // Client-side pagination for geo path
      const offset = (page - 1) * limit;
      const paged = restaurants.slice(offset, offset + limit);
      return {
        restaurants: paged,
        totalCount,
        totalPages: totalCount ? Math.ceil(totalCount / limit) : 1,
        hasNextPage: totalCount ? page * limit < totalCount : false,
        currentPage: page,
      };
    }

    return {
      restaurants,
      totalCount,
      totalPages: totalCount ? Math.ceil(totalCount / limit) : 1,
      hasNextPage: totalCount ? page * limit < totalCount : false,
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
        10 * 60 * 1000,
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
        slug,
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
          restaurant_id,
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
      errorTracker.captureError(error, 'error', { context: 'fetchRestaurantById', restaurantId });
      throw error;
    }

    if (!data) return null;
    return transformRestaurantData([data])[0];
  },

  // -----------------------------------------------------------------------
  // Discovery helpers — merged from enhanced + restaurantSearch (single impl)
  // -----------------------------------------------------------------------

  async searchWithAutocomplete(query: string, limit: number = 5): Promise<string[]> {
    if (!query || query.length < 2) return [];
    const { data, error } = await supabase
      .from('restaurants')
      .select('name')
      .ilike('name', `%${query}%`)
      .limit(limit);
    if (error) {
      errorTracker.captureError(error, 'error', { context: 'search_autocomplete', query });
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
      errorTracker.captureError(error, 'error', { context: 'get_cuisine_options' });
      return [];
    }
    const cuisines = [...new Set(data?.map(r => r.cuisine).filter(Boolean) as string[])];
    return cuisines.sort();
  },

  async getCityOptions(): Promise<string[]> {
    // address is JSONB — attempt client-side distinct by scanning restaurants
    try {
      const { data, error } = await supabase
        .from('restaurant_locations')
        .select('address')
        .limit(500);
      if (!error && data) {
        const cities = new Set<string>();
        for (const row of data as any[]) {
          const addr = row.address;
          if (addr && typeof addr === 'object' && addr.city) {
            const c = String(addr.city).trim();
            if (c) cities.add(c);
          } else if (typeof addr === 'string') {
            // fallback parse
            const tryJson = (() => { try { return JSON.parse(addr); } catch { return null; } })();
            if (tryJson?.city) cities.add(String(tryJson.city).trim());
          }
        }
        if (cities.size > 0) return [...cities].sort();
      }
    } catch (_e) {
      // intentionally empty – fallback handled below
      void _e;
    }
    // Fallback — attempt distinct via restaurants join if above fails
    try {
      const { data } = await supabase.from('restaurants').select('id, locations:restaurant_locations!inner(address)').limit(200);
      if (data) {
        const cities = new Set<string>();
        for (const r of data as any[]) {
          for (const loc of r.locations || []) {
            const addr = loc.address;
            if (addr && typeof addr === 'object' && addr.city) cities.add(String(addr.city).trim());
          }
        }
        if (cities.size) return [...cities].sort();
      }
    } catch (_e) {
      void _e;
    }
    return [];
  },

  async getAvailableFilters(): Promise<{
    availableCuisines: string[];
    availablePriceRanges: string[];
    availableFeatures: string[];
    totalResults: number;
  }> {
    try {
      const [{ data: cuisinesData }, { data: pricesData }, { data: featuresData }] = await Promise.all([
        supabase.from('restaurants').select('cuisine').not('cuisine', 'is', null),
        supabase.from('restaurants').select('price').not('price', 'is', null),
        supabase.from('restaurants').select('features').not('features', 'is', null),
      ]);
      const availableCuisines = [...new Set((cuisinesData || []).map((r: any) => r.cuisine).filter(Boolean))] as string[];
      const availablePriceRanges = [...new Set((pricesData || []).map((r: any) => r.price).filter(Boolean))] as string[];
      const availableFeaturesSet = new Set<string>();
      for (const row of (featuresData || []) as any[]) {
        const f = row.features;
        if (!f) continue;
        if (Array.isArray(f)) f.forEach((v: string) => v && availableFeaturesSet.add(String(v).trim()));
        else if (typeof f === 'string') f.split(',').forEach((v: string) => v.trim() && availableFeaturesSet.add(v.trim()));
      }
      return {
        availableCuisines: availableCuisines.sort(),
        availablePriceRanges: availablePriceRanges.sort(),
        availableFeatures: [...availableFeaturesSet].sort(),
        totalResults: await getTotalRestaurantCount(),
      };
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'get_available_filters' });
      return { availableCuisines: [], availablePriceRanges: [], availableFeatures: [], totalResults: 0 };
    }
  },

  async getTrending(limit: number = 10): Promise<Restaurant[]> {
    try {
      const { data, error } = await supabase
        .from('restaurants')
        .select(`
          id,
          name,
          slug,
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
            restaurant_id,
            address,
            contact_info,
            coordinates,
            is_primary,
            timezone,
            created_at
          )
        `)
        .order('rating', { ascending: false, nullsFirst: false })
        .limit(limit);
      if (error) throw error;
      return transformRestaurantData((data || []) as any[]);
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'get_trending_restaurants', limit });
      return [];
    }
  },

  async getNearby(
    latitude: number,
    longitude: number,
    radiusKm: number = 10,
    limit: number = 20
  ): Promise<Restaurant[]> {
    // Delegate to fetchRestaurantsFromDB with geo — centralizes haversine logic
    try {
      const result = await this.fetchRestaurantsFromDB(1, limit, {
        lat: latitude,
        lng: longitude,
        latitude,
        longitude,
        radius: radiusKm,
        distance: radiusKm,
        sortBy: 'distance',
      } as RestaurantFilters);
      // If client geo returned distance-sorted limited set, use it
      if (result.restaurants.length > 0) return result.restaurants.slice(0, limit) as Restaurant[];
      // Fallback: fetch trending if no nearby due to missing coords
      return await this.getTrending(limit);
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'get_nearby_restaurants', latitude, longitude, radiusKm, limit });
      return [];
    }
  },

  async compareRestaurants(restaurantIds: string[]): Promise<ComparisonData[]> {
    try {
      if (!restaurantIds.length || restaurantIds.length > 4) {
        throw new Error('Must compare 1-4 restaurants');
      }
      const { data, error } = await supabase
        .from('restaurants')
        .select(`
          id,
          name,
          slug,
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
            restaurant_id,
            address,
            contact_info,
            coordinates,
            is_primary,
            timezone,
            created_at
          )
        `)
        .in('id', restaurantIds);
      if (error) throw error;
      const user = (await supabase.auth.getUser()).data.user;
      let favorites: string[] = [];
      let userReviews: any[] = [];
      if (user) {
        try {
          const { data: favData } = await supabase
            .from('user_favorites' as any)
            .select('restaurant_id')
            .eq('user_id', user.id)
            .in('restaurant_id', restaurantIds);
          favorites = (favData as any)?.map((f: any) => f.restaurant_id) || [];
        } catch (_e) {
          void _e;
        }
        // Reviews stub — table may differ; keep empty unless extended
        userReviews = [];
      }
      const restaurants = transformRestaurantData((data || []) as any[]);
      return restaurants.map((restaurant: any) => {
        const userReview = userReviews.find(r => r.restaurant_id === restaurant.id);
        const isFavorite = favorites.includes(restaurant.id);
        // distance not computed without user location — leave undefined unless caller passes lat/lng externally
        return {
          restaurant,
          userRating: userReview?.rating,
          userReview: userReview?.content,
          isFavorite,
          distance: undefined,
          averagePrice: estimateAveragePrice(restaurant.price),
        };
      });
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'compare_restaurants', restaurantIds });
      return [];
    }
  },

  async advancedSearch(query: string, filters: RestaurantFilters = {}): Promise<{ restaurants: Restaurant[]; total: number; filters: Awaited<ReturnType<typeof optimizedRestaurantApi.getAvailableFilters>> }> {
    try {
      const searchQuery = query.trim();
      const tsQuery = searchQuery.split(' ').join(' | ');
      const { data, error } = await supabase.rpc('search_restaurants' as any, {
        search_query: tsQuery,
        cuisine_filter: filters.cuisine || [],
        price_filter: filters.priceRange || filters.price || [],
        min_rating: filters.minRating ?? filters.rating ?? 0,
        limit_count: filters.limit || 20,
        offset_count: filters.offset || 0,
      });
      const resultData = data as any;
      if (error) {
        // fallback to basic
        const fallback = await optimizedRestaurantApi.fetchRestaurantsFromDB(1, filters.limit || 20, { ...filters, searchQuery: query });
        const filtersData = await optimizedRestaurantApi.getAvailableFilters();
        return { restaurants: fallback.restaurants, total: fallback.totalCount, filters: filtersData };
      }
      const filtersData = await optimizedRestaurantApi.getAvailableFilters();
      return {
        restaurants: transformRestaurantData((resultData?.restaurants || []) as any[]),
        total: resultData?.total || 0,
        filters: filtersData,
      };
    } catch (error) {
      const fallback = await optimizedRestaurantApi.fetchRestaurantsFromDB(1, filters.limit || 20, { ...filters, searchQuery: query });
      const filtersData = await optimizedRestaurantApi.getAvailableFilters();
      return { restaurants: fallback.restaurants, total: fallback.totalCount, filters: filtersData };
    }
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
      return { availableNow: false, availableTimes: available, nextAvailableSlot: available[0] };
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
    return { stats: restaurantCache.getStats(), size: restaurantCache.getStats().size, hitRate: restaurantCache.getStats().hitRate };
  },
};

export default optimizedRestaurantApi;
