import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { optimizedRestaurantApi } from "@/api/restaurant/optimized";
import { RestaurantFilters } from "@/api/restaurant/enhanced";
import { usePagination } from "@/hooks/use-pagination";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { useScreenReader } from "@/hooks/use-screen-reader";
import { useAuth } from "@/hooks/use-auth";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useIsMobile } from "@/hooks/use-mobile";
import { parseUnifiedFilters, syncUnifiedFiltersToUrl, toRestaurantFilters, getRestaurantHref, UnifiedFilters } from "@/lib/restaurantUrl";

const ITEMS_PER_PAGE = 12;

export function useRestaurantsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { announce, ScreenReaderAnnouncer } = useScreenReader();
  const { user } = useAuth();
  const isMobile = useIsMobile();

  // Canonical parse — single source of truth, backward compat handled inside
  const parsedFilters = useMemo(() => parseUnifiedFilters(searchParams), [searchParams]);

  const [filters, setFilters] = useState<UnifiedFilters>(parsedFilters);
  const [useInfiniteScrollMode, setUseInfiniteScrollMode] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);

  // Keep state in sync with URL (back/forward, external nav)
  useEffect(() => {
    setFilters(parsedFilters);
  }, [parsedFilters]);

  const viewMode = (filters.view ?? 'grid') as 'grid' | 'list' | 'map';

  const { favoriteIds, isLoading: isLoadingFavorites } = useFavoriteIds();

  const syncToUrl = (next: UnifiedFilters, page: number) => {
    const withPage: UnifiedFilters = { ...next };
    if (page && page > 1) withPage.page = page;
    else delete withPage.page;
    const params = syncUnifiedFiltersToUrl(withPage);
    setSearchParams(params, { replace: true });
  };

  const {
    currentPage,
    goToPage,
    goToNextPage,
  } = usePagination({
    totalItems: 0,
    itemsPerPage: ITEMS_PER_PAGE,
    initialPage: parsedFilters.page ?? 1,
  });

  // Keep page in sync when URL changes externally
  useEffect(() => {
    const pageFromUrl = parsedFilters.page ?? 1;
    if (pageFromUrl !== currentPage) goToPage(pageFromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsedFilters.page]);

  const restaurantFilters: RestaurantFilters = useMemo(() => {
    const base = toRestaurantFilters(filters);
    if (filters.favoritesOnly && user && favoriteIds?.length) {
      return { ...base, favoriteIds };
    }
    return base;
  }, [filters, user, favoriteIds]);

  const {
    data: restaurantData,
    isLoading,
    error,
    refetch
  } = useQuery({
    enabled: !(filters.favoritesOnly && user && isLoadingFavorites),
    queryKey: ["restaurants-optimized", restaurantFilters, currentPage],
    queryFn: async () => {
      try {
        const result = await optimizedRestaurantApi.fetchRestaurantsFromDB(currentPage, ITEMS_PER_PAGE, restaurantFilters);
        return result;
      } catch (err) {
        throw err;
      }
    },
    retry: 2,
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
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

  const handleFiltersChange = (newFilters: UnifiedFilters) => {
    const cleaned: UnifiedFilters = { ...newFilters };
    delete cleaned.page;
    setFilters(cleaned);
    goToPage(1);
    syncToUrl(cleaned, 1);
    announce("Filters updated, searching for restaurants");
    if (isMobile) setIsFilterSheetOpen(false);
  };

  const handleViewModeChange = (mode: 'grid' | 'list' | 'map') => {
    const next: UnifiedFilters = { ...filters, view: mode };
    setFilters(next);
    syncToUrl(next, currentPage);
    announce(`View changed to ${mode} layout`);
  };

  const handleRestaurantClick = (restaurant: { slug?: string | null; id: string; name?: string }) => {
    navigate(getRestaurantHref(restaurant));
    if (restaurant.name) announce(`Navigating to ${restaurant.name}`);
  };

  const clearFilters = () => {
    const keepView = filters.view ? { view: filters.view } as UnifiedFilters : {};
    setFilters(keepView);
    goToPage(1);
    syncToUrl(keepView, 1);
    announce("Filters cleared");
    if (isMobile) setIsFilterSheetOpen(false);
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
    // Sync page changes to URL (preserve filters)
    syncToUrl(filters, currentPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage]);

  const isContentLoading = isLoading || !!(filters.favoritesOnly && user && isLoadingFavorites);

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
