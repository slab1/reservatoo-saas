
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { optimizedRestaurantApi } from "@/api/restaurant/optimized";
import { RestaurantFilters } from "@/api/restaurant/enhanced";
import { usePagination } from "@/hooks/use-pagination";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { useScreenReader } from "@/hooks/use-screen-reader";
import { performanceUtils } from "@/utils/performance";
import { useAuth } from "@/hooks/use-auth";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useIsMobile } from "@/hooks/use-mobile";

const ITEMS_PER_PAGE = 12;

export function useRestaurantsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { announce, ScreenReaderAnnouncer } = useScreenReader();
  const { user } = useAuth();
  const isMobile = useIsMobile();

  const parseFiltersFromUrl = (): RestaurantFilters => {
    const f: RestaurantFilters = {};
    const search = searchParams.get("search");
    const cuisine = searchParams.get("cuisine");
    const price = searchParams.get("price");
    const rating = searchParams.get("rating");
    const city = searchParams.get("city");
    const sortBy = searchParams.get("sortBy");
    const favorites = searchParams.get("favorites");
    if (search) f.search = search;
    if (cuisine) f.cuisine = cuisine.split(",").filter(Boolean);
    if (price) f.priceRange = price.split(",").filter(Boolean);
    if (rating) f.minRating = Number(rating) || undefined;
    if (city) f.city = city;
    if (sortBy) f.sortBy = sortBy as RestaurantFilters["sortBy"];
    if (favorites === "1") f.favoritesOnly = true;
    return f;
  };

  const [filters, setFilters] = useState<RestaurantFilters>(parseFiltersFromUrl);
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid');
  const [useInfiniteScrollMode, setUseInfiniteScrollMode] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  
  const { favoriteIds, isLoading: isLoadingFavorites } = useFavoriteIds();

  const syncFiltersToUrl = (f: RestaurantFilters, page: number) => {
    const params = new URLSearchParams();
    if (f.search) params.set("search", f.search);
    if (f.cuisine?.length) params.set("cuisine", f.cuisine.join(","));
    if (f.priceRange?.length) params.set("price", f.priceRange.join(","));
    if (f.minRating) params.set("rating", String(f.minRating));
    if (f.city) params.set("city", f.city);
    if (f.sortBy) params.set("sortBy", f.sortBy);
    if (f.favoritesOnly) params.set("favorites", "1");
    if (page > 1) params.set("page", String(page));
    setSearchParams(params, { replace: true });
  };

  const {
    currentPage,
    goToPage,
    goToNextPage,
  } = usePagination({
    totalItems: 0, // Placeholder
    itemsPerPage: ITEMS_PER_PAGE,
    initialPage: Number(searchParams.get("page")) || 1,
  });

  const apiFilters: RestaurantFilters = {
    ...filters,
    ...(filters.favoritesOnly && user ? { favoriteIds } : {}),
  };
  
  const {
    data: restaurantData,
    isLoading,
    error,
    refetch
  } = useQuery({
    enabled: !(filters.favoritesOnly && user && isLoadingFavorites),
    queryKey: ["restaurants-optimized", apiFilters, currentPage],
    queryFn: async () => {
      console.log('[Restaurants] Fetching restaurants with filters:', apiFilters);
      try {
        const result = await optimizedRestaurantApi.fetchRestaurantsFromDB(currentPage, ITEMS_PER_PAGE, apiFilters);
        console.log('[Restaurants] Fetched successfully:', result.totalCount, 'restaurants');
        return result;
      } catch (err) {
        console.error('[Restaurants] Fetch error:', err);
        throw err;
      }
    },
    retry: 2,
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,   // 10 minutes
  });

  const {
    totalPages,
    hasNextPage,
  } = usePagination({
    totalItems: restaurantData?.totalCount || 0,
    itemsPerPage: ITEMS_PER_PAGE,
    initialPage: currentPage,
  });

  const { isFetching } = useInfiniteScroll({
    hasNextPage: hasNextPage && useInfiniteScrollMode,
    fetchNextPage: goToNextPage,
    isLoading,
  });

  const debouncedFilterChange = performanceUtils.debounce((newFilters: RestaurantFilters) => {
    setFilters(newFilters);
    goToPage(1);
    syncFiltersToUrl(newFilters, 1);
    announce("Filters updated, searching for restaurants");
  }, 300);

  const handleFiltersChange = (newFilters: RestaurantFilters) => {
    debouncedFilterChange(newFilters);
    if (isMobile) {
      setIsFilterSheetOpen(false);
    }
  };

  const handleViewModeChange = (mode: 'grid' | 'list' | 'map') => {
    setViewMode(mode);
    announce(`View changed to ${mode} layout`);
  };

  const handleRestaurantClick = (restaurant: any) => {
    const identifier = restaurant.slug || restaurant.id;
    navigate(`/booking/${identifier}`);
    announce(`Navigating to book at ${restaurant.name}`);
  };

  const clearFilters = () => {
    setFilters({});
    goToPage(1);
    syncFiltersToUrl({}, 1);
    announce("Filters cleared");
    if (isMobile) {
      setIsFilterSheetOpen(false);
    }
  };

  const handleRetry = () => {
    refetch();
    announce("Retrying to load restaurants");
  };

  useEffect(() => {
    if (restaurantData?.totalCount !== undefined) {
      announce(`${restaurantData.totalCount} restaurants found`);
    }
  }, [restaurantData?.totalCount, announce]);

  useEffect(() => {
    syncFiltersToUrl(filters, currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  const isContentLoading = isLoading || (filters.favoritesOnly && user && isLoadingFavorites);

  return {
    isMobile,
    filters,
    viewMode,
    useInfiniteScrollMode,
    isFilterSheetOpen,
    restaurantData,
    isLoading: isContentLoading,
    error,
    isFetching,
    hasNextPage,
    currentPage,
    totalPages,
    handleFiltersChange,
    handleViewModeChange,
    handleRestaurantClick,
    clearFilters,
    handleRetry,
    setUseInfiniteScrollMode,
    setIsFilterSheetOpen,
    goToPage,
    announce,
    ScreenReaderAnnouncer,
    isLoadingFavorites,
  };
}
