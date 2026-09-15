/**
 * Unified discovery URL schema — single source of truth for restaurant filters.
 * Owns canonical param names, normalization, and href helpers.
 */

export type UnifiedSort = 'rating' | 'price_asc' | 'price_desc' | 'newest' | 'distance';
export type UnifiedView = 'grid' | 'list' | 'map';

export interface UnifiedFilters {
  q?: string;
  cuisine?: string[];
  price?: string[];
  rating?: number;
  city?: string;
  features?: string[];
  sort?: UnifiedSort;
  lat?: number;
  lng?: number;
  radius?: number;
  favoritesOnly?: boolean;
  page?: number;
  view?: UnifiedView;
}

// ——— normalization helpers ———

const VALID_PRICE = new Set(['$', '$$', '$$$', '$$$$']);
const VALID_SORT = new Set<UnifiedSort>(['rating', 'price_asc', 'price_desc', 'newest', 'distance']);
const VALID_VIEW = new Set<UnifiedView>(['grid', 'list', 'map']);

function parseCsv(raw: string | null): string[] | undefined {
  if (!raw) return undefined;
  const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
  return parts.length ? parts : undefined;
}

function normalizeCuisineList(list?: string[]): string[] | undefined {
  if (!list?.length) return undefined;
  const norm = list.map(c => c.trim().toLowerCase()).filter(Boolean);
  return norm.length ? [...new Set(norm)] : undefined;
}

function normalizePriceList(list?: string[]): string[] | undefined {
  if (!list?.length) return undefined;
  const norm = list.map(p => p.trim()).filter(Boolean).filter(p => VALID_PRICE.has(p));
  return norm.length ? [...new Set(norm)] : undefined;
}

function normalizeFeatureList(list?: string[]): string[] | undefined {
  if (!list?.length) return undefined;
  const norm = list.map(f => f.trim().toLowerCase()).filter(Boolean);
  return norm.length ? [...new Set(norm)] : undefined;
}

function normalizeCity(city?: string): string | undefined {
  if (!city) return undefined;
  const trimmed = city.trim();
  if (!trimmed) return undefined;
  // slug-ish: lowercase, keep original for display but store slug form
  return trimmed.toLowerCase();
}

function parseNumber(raw: string | null): number | undefined {
  if (raw == null || raw === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

function warnLegacy(from: string, to: string) {
  if (typeof console !== 'undefined' && console.warn) {
    console.warn(`[restaurantUrl] Legacy param "${from}" detected — mapping to canonical "${to}". Please migrate URLs.`);
  }
}

// ——— parse ———

export function parseUnifiedFilters(searchParams: URLSearchParams): UnifiedFilters {
  const f: UnifiedFilters = {};

  // Canonical first, then legacy fallbacks
  // q: canonical 'q', legacy 'search' | 'query'
  const qCanonical = searchParams.get('q');
  const qLegacySearch = searchParams.get('search');
  const qLegacyQuery = searchParams.get('query');
  if (qCanonical) f.q = qCanonical;
  else if (qLegacySearch) { f.q = qLegacySearch; warnLegacy('search', 'q'); }
  else if (qLegacyQuery) { f.q = qLegacyQuery; warnLegacy('query', 'q'); }

  // cuisine: canonical 'cuisine' CSV lowercase, legacy already same name but may be mixed case
  const cuisineRaw = searchParams.get('cuisine');
  if (cuisineRaw) {
    const parsed = parseCsv(cuisineRaw);
    f.cuisine = normalizeCuisineList(parsed);
  }

  // price: canonical 'price' CSV, legacy 'priceRange'
  const priceCanonical = searchParams.get('price');
  const priceLegacy = searchParams.get('priceRange');
  if (priceCanonical) {
    f.price = normalizePriceList(parseCsv(priceCanonical));
  } else if (priceLegacy) {
    f.price = normalizePriceList(parseCsv(priceLegacy));
    warnLegacy('priceRange', 'price');
  }

  // rating: canonical 'rating', legacy 'minRating'
  const ratingCanonical = searchParams.get('rating');
  const ratingLegacy = searchParams.get('minRating');
  const ratingStr = ratingCanonical ?? ratingLegacy;
  if (ratingStr != null) {
    if (ratingLegacy && !ratingCanonical) warnLegacy('minRating', 'rating');
    const n = Number(ratingStr);
    if (Number.isFinite(n) && n > 0) f.rating = n;
  }

  // city: canonical 'city', legacy 'location' | 'city' already
  const cityCanonical = searchParams.get('city');
  const cityLegacy = searchParams.get('location');
  if (cityCanonical) f.city = normalizeCity(cityCanonical);
  else if (cityLegacy) { f.city = normalizeCity(cityLegacy); warnLegacy('location', 'city'); }

  // features: canonical 'features' CSV
  const featuresRaw = searchParams.get('features');
  if (featuresRaw) {
    f.features = normalizeFeatureList(parseCsv(featuresRaw));
  }

  // sort: canonical 'sort', legacy 'sortBy'
  const sortCanonical = searchParams.get('sort');
  const sortLegacy = searchParams.get('sortBy');
  const sortVal = sortCanonical ?? sortLegacy;
  if (sortVal) {
    if (sortLegacy && !sortCanonical) warnLegacy('sortBy', 'sort');
    if (VALID_SORT.has(sortVal as UnifiedSort)) f.sort = sortVal as UnifiedSort;
  }

  // view
  const viewRaw = searchParams.get('view');
  if (viewRaw && VALID_VIEW.has(viewRaw as UnifiedView)) f.view = viewRaw as UnifiedView;

  // geo
  const lat = parseNumber(searchParams.get('lat'));
  const lng = parseNumber(searchParams.get('lng'));
  const lngAlias = parseNumber(searchParams.get('lon'));
  const radius = parseNumber(searchParams.get('radius'));
  if (lat !== undefined) f.lat = lat;
  if (lng !== undefined) f.lng = lng;
  else if (lngAlias !== undefined) { f.lng = lngAlias; warnLegacy('lon', 'lng'); }
  if (radius !== undefined) f.radius = radius;

  // favorites: canonical 'favorites' or 'favoritesOnly'
  const favRaw = searchParams.get('favorites') ?? searchParams.get('favoritesOnly');
  if (favRaw != null) {
    if (searchParams.get('favoritesOnly') && !searchParams.get('favorites')) warnLegacy('favoritesOnly', 'favorites');
    f.favoritesOnly = favRaw === '1' || favRaw === 'true';
    if (!f.favoritesOnly) delete f.favoritesOnly;
  }

  // page
  const page = parseNumber(searchParams.get('page'));
  if (page !== undefined && page > 0) f.page = Math.floor(page);

  // Clean empty arrays
  if (f.cuisine?.length === 0) delete f.cuisine;
  if (f.price?.length === 0) delete f.price;
  if (f.features?.length === 0) delete f.features;
  if (f.q === '') delete f.q;
  if (f.city === '') delete f.city;

  return f;
}

// ——— sync ———

export function syncUnifiedFiltersToUrl(filters: UnifiedFilters): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.q) params.set('q', filters.q);
  if (filters.cuisine?.length) params.set('cuisine', filters.cuisine.join(','));
  if (filters.price?.length) params.set('price', filters.price.join(','));
  if (filters.rating && filters.rating > 0) params.set('rating', String(filters.rating));
  if (filters.city) params.set('city', filters.city);
  if (filters.features?.length) params.set('features', filters.features.join(','));
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.view) params.set('view', filters.view);
  if (filters.lat !== undefined) params.set('lat', String(filters.lat));
  if (filters.lng !== undefined) params.set('lng', String(filters.lng));
  if (filters.radius !== undefined) params.set('radius', String(filters.radius));
  if (filters.favoritesOnly) params.set('favorites', '1');
  if (filters.page && filters.page > 1) params.set('page', String(filters.page));

  return params;
}

// ——— href helpers (centralized slug||id) ———

export function getRestaurantHref(restaurant: { slug?: string | null; id: string }): string {
  const identifier = (restaurant.slug && String(restaurant.slug).trim()) || restaurant.id;
  return `/restaurants/${identifier}`;
}

export function getBookingHref(restaurant: { slug?: string | null; id: string }): string {
  // Booking route is /booking/:restaurantId — keep id for booking, slug for display
  return `/booking/${restaurant.id}`;
}

// ——— adapter helpers for legacy RestaurantFilters shapes ———

/**
 * Map UnifiedFilters → canonical RestaurantFilters (optimized is source of truth).
 * Handles all UnifiedFilters fields — text, cuisine, price, rating, city,
 * features, sort, geo (lat/lng/radius), favorites. Keeps aliases for
 * backward compat with both enhanced and legacy SearchFilters shapes.
 */
export function toRestaurantFilters(unified: UnifiedFilters): import('@/api/restaurant/optimized').RestaurantFilters {
  return {
    // text — populate all aliases so any consumer shape works
    search: unified.q,
    searchQuery: unified.q,
    q: unified.q,
    query: unified.q,
    // cuisine / price / rating
    cuisine: unified.cuisine,
    priceRange: unified.price,
    price: unified.price,
    minRating: unified.rating,
    rating: unified.rating,
    city: unified.city,
    features: unified.features,
    sortBy: unified.sort as any,
    favoritesOnly: unified.favoritesOnly,
    // geo — unified + legacy aliases, canonical layer normalizes all
    lat: unified.lat,
    lng: unified.lng,
    latitude: unified.lat,
    longitude: unified.lng,
    radius: unified.radius,
    distance: unified.radius,
  };
}

/**
 * Map UnifiedFilters → SearchFilters (for restaurantSearch API compatibility).
 * Now delegates to same canonical field set; kept for deprecated wrapper consumers.
 */
export function toSearchFilters(unified: UnifiedFilters): import('@/api/restaurantSearch').SearchFilters {
  return {
    query: unified.q,
    cuisine: unified.cuisine,
    priceRange: unified.price,
    rating: unified.rating,
    location: unified.city,
    features: unified.features,
    sortBy: (unified.sort as any) ?? 'rating',
    latitude: unified.lat,
    longitude: unified.lng,
    distance: unified.radius,
  };
}
