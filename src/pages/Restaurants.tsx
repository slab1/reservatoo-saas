import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { optimizedRestaurantApi } from "@/api/restaurant/optimized";
import { RestaurantFilters } from "@/api/restaurant/enhanced";
import { EnhancedRestaurantFilters } from "@/components/restaurants/EnhancedRestaurantFilters";
import { ErrorDisplay } from "@/components/restaurants/ErrorDisplay";
import { EnhancedLoadingSpinner } from "@/components/ui/enhanced-loading-spinner";
import { usePagination } from "@/hooks/use-pagination";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { useScreenReader } from "@/hooks/use-screen-reader";
import { SkipLink } from "@/components/accessibility/SkipLink";
import { GlobalErrorBoundary } from "@/components/ErrorBoundary/GlobalErrorBoundary";
import { performanceUtils } from "@/utils/performance";
import { RestaurantsHeader } from "@/components/restaurants/RestaurantsHeader";
import { RestaurantsViewControls } from "@/components/restaurants/RestaurantsViewControls";
import { RestaurantsContent } from "@/components/restaurants/RestaurantsContent";
import RestaurantDetails from "./RestaurantDetails";
import { useAuth } from "@/hooks/use-auth";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SlidersHorizontal } from "lucide-react";

const ITEMS_PER_PAGE = 12;

export default function Restaurants() {
  // Router hooks
  const { id } = useParams();
  const navigate = useNavigate();

  // Custom hooks
  const { announce, ScreenReaderAnnouncer } = useScreenReader();
  const { user } = useAuth();
  const isMobile = useIsMobile();

  // State management
  const [filters, setFilters] = useState<RestaurantFilters>({});
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid');
  const [useInfiniteScrollMode, setUseInfiniteScrollMode] = useState(false);
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  
  const { favoriteIds, isLoading: isLoadingFavorites } = useFavoriteIds(user?.id);

  // Pagination setup
  const {
    currentPage,
    goToPage,
    goToNextPage,
  } = usePagination({
    totalItems: 0, // Placeholder
    itemsPerPage: ITEMS_PER_PAGE,
  });

  // API Filters
  const apiFilters: RestaurantFilters = {
    ...filters,
    ...(filters.favoritesOnly && user ? { favoriteIds } : {}),
  };
  
  // Data fetching with performance monitoring
  const {
    data: restaurantData,
    isLoading,
    error,
    refetch
  } = useQuery({
    enabled: !id && !(filters.favoritesOnly && user && isLoadingFavorites),
    queryKey: ["restaurants-optimized", apiFilters, currentPage],
    queryFn: async () => {
      return await performanceUtils.measureApiCall(
        () => optimizedRestaurantApi.getPaginatedWithCache(currentPage, ITEMS_PER_PAGE, apiFilters),
        'restaurants-paginated'
      );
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

  // Infinite scroll setup
  const { isFetching } = useInfiniteScroll({
    hasNextPage: hasNextPage && useInfiniteScrollMode,
    fetchNextPage: goToNextPage,
    isLoading,
  });

  // Debounced filter handler
  const debouncedFilterChange = performanceUtils.debounce((newFilters: RestaurantFilters) => {
    setFilters(newFilters);
    goToPage(1);
    announce("Filters updated, searching for restaurants");
  }, 300);

  // Event handlers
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

  const handleRestaurantClick = (restaurantId: string, restaurantName: string) => {
    navigate(`/restaurants/${restaurantId}`);
    announce(`Navigating to ${restaurantName} details`);
  };

  const clearFilters = () => {
    setFilters({});
    goToPage(1);
    announce("Filters cleared");
    if (isMobile) {
      setIsFilterSheetOpen(false);
    }
  };

  const handleRetry = () => {
    refetch();
    announce("Retrying to load restaurants");
  };

  const handleMapboxToken = (token: string) => {
    setMapboxToken(token);
  };

  // Effects
  useEffect(() => {
    // This effect is tricky. `refetch` will use the latest `apiFilters` from the `useQuery` definition.
    // However, if only currentPage changes, we might want to refetch without re-running all hooks.
    // The current `useQuery` depends on `currentPage` in its key, so it will refetch automatically.
    // Let's remove this effect to avoid double fetches.
  }, [currentPage]);

  useEffect(() => {
    if (restaurantData?.totalCount !== undefined) {
      announce(`${restaurantData.totalCount} restaurants found`);
    }
  }, [restaurantData?.totalCount, announce]);

  // Early return for restaurant details
  if (id) {
    return <RestaurantDetails />;
  }

  const isContentLoading = isLoading || (filters.favoritesOnly && user && isLoadingFavorites);

  // Loading state
  if (isContentLoading) {
    return (
      <>
        <SkipLink href="#main-content">Skip to main content</SkipLink>
        <ScreenReaderAnnouncer />
        <main id="main-content" className="flex-1" role="main">
          <div className="container mx-auto px-4 py-12" role="status" aria-label="Loading restaurants">
            <EnhancedLoadingSpinner 
              size="lg" 
              text={isLoadingFavorites ? "Loading your favorites..." : "Loading restaurants..."} 
              variant="default"
            />
          </div>
        </main>
      </>
    );
  }

  // Error state
  if (error) {
    return (
      <>
        <SkipLink href="#main-content">Skip to main content</SkipLink>
        <ScreenReaderAnnouncer />
        <main id="main-content" className="flex-1" role="main">
          <div className="container mx-auto px-4 py-12" role="alert">
            <ErrorDisplay 
              message={error instanceof Error ? error.message : "Unable to load restaurants"}
              onRetry={handleRetry}
            />
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <SkipLink href="#main-content">Skip to main content</SkipLink>
      <ScreenReaderAnnouncer />
      
      <main id="main-content" className="flex-1" role="main">
        <section className="bg-muted/30 py-8 md:py-12">
          <div className="container mx-auto px-4">
            <RestaurantsHeader />

            <div className="mb-6">
              {isMobile ? (
                <Sheet open={isFilterSheetOpen} onOpenChange={setIsFilterSheetOpen}>
                  <SheetTrigger asChild>
                    <Button variant="outline" className="w-full flex items-center justify-center gap-2">
                      <SlidersHorizontal className="h-4 w-4" />
                      <span>Filter Restaurants</span>
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-full sm:max-w-xs">
                    <SheetHeader>
                      <SheetTitle>Filters</SheetTitle>
                    </SheetHeader>
                    <div className="py-4">
                      <GlobalErrorBoundary level="component">
                        <EnhancedRestaurantFilters
                          filters={filters}
                          onFiltersChange={handleFiltersChange}
                          onClearFilters={clearFilters}
                        />
                      </GlobalErrorBoundary>
                    </div>
                  </SheetContent>
                </Sheet>
              ) : (
                <GlobalErrorBoundary level="component">
                  <EnhancedRestaurantFilters 
                    filters={filters}
                    onFiltersChange={handleFiltersChange}
                    onClearFilters={clearFilters}
                  />
                </GlobalErrorBoundary>
              )}
            </div>

            <GlobalErrorBoundary level="component">
              <RestaurantsViewControls
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                useInfiniteScrollMode={useInfiniteScrollMode}
                onInfiniteScrollModeChange={setUseInfiniteScrollMode}
                totalCount={restaurantData?.totalCount || 0}
              />
            </GlobalErrorBoundary>

            <GlobalErrorBoundary level="component">
              <div className="space-y-6">
                <RestaurantsContent
                  viewMode={viewMode}
                  restaurants={restaurantData?.restaurants || []}
                  isLoading={false}
                  isFetching={isFetching}
                  useInfiniteScrollMode={useInfiniteScrollMode}
                  hasNextPage={hasNextPage}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  mapboxToken={mapboxToken}
                  onRestaurantClick={handleRestaurantClick}
                  onMapboxTokenSet={handleMapboxToken}
                  onPageChange={goToPage}
                  clearFilters={clearFilters}
                />
              </div>
            </GlobalErrorBoundary>
          </div>
        </section>
      </main>
    </>
  );
}
