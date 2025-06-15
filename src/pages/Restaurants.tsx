
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { optimizedRestaurantApi } from "@/api/restaurant/optimized";
import { RestaurantFilters } from "@/api/restaurant/enhanced";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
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

const ITEMS_PER_PAGE = 12;

export default function Restaurants() {
  // Router hooks
  const { id } = useParams();
  const navigate = useNavigate();

  // Custom hooks
  const { announce, ScreenReaderAnnouncer } = useScreenReader();

  // State management
  const [filters, setFilters] = useState<RestaurantFilters>({});
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid');
  const [useInfiniteScrollMode, setUseInfiniteScrollMode] = useState(false);
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);

  // Data fetching with performance monitoring
  const {
    data: restaurantData,
    isLoading,
    error,
    refetch
  } = useQuery({
    enabled: !id,
    queryKey: ["restaurants-optimized", filters],
    queryFn: async () => {
      return await performanceUtils.measureApiCall(
        () => optimizedRestaurantApi.getPaginatedWithCache(1, ITEMS_PER_PAGE, filters),
        'restaurants-paginated'
      );
    },
    retry: 2,
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000,   // 10 minutes
  });

  // Pagination setup
  const {
    currentPage,
    totalPages,
    goToPage,
    goToNextPage,
    hasNextPage
  } = usePagination({
    totalItems: restaurantData?.totalCount || 0,
    itemsPerPage: ITEMS_PER_PAGE,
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
    if (currentPage > 1) {
      refetch();
    }
  }, [currentPage, refetch]);

  useEffect(() => {
    if (restaurantData?.totalCount !== undefined) {
      announce(`${restaurantData.totalCount} restaurants found`);
    }
  }, [restaurantData?.totalCount, announce]);

  // Early return for restaurant details
  if (id) {
    return <RestaurantDetails />;
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <SkipLink href="#main-content">Skip to main content</SkipLink>
        <ScreenReaderAnnouncer />
        <Header />
        <main id="main-content" className="flex-1" role="main">
          <div className="container mx-auto px-4 py-12" role="status" aria-label="Loading restaurants">
            <EnhancedLoadingSpinner 
              size="lg" 
              text="Loading restaurants..." 
              variant="default"
            />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex min-h-screen flex-col">
        <SkipLink href="#main-content">Skip to main content</SkipLink>
        <ScreenReaderAnnouncer />
        <Header />
        <main id="main-content" className="flex-1" role="main">
          <div className="container mx-auto px-4 py-12" role="alert">
            <ErrorDisplay 
              message={error instanceof Error ? error.message : "Unable to load restaurants"}
              onRetry={handleRetry}
            />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink href="#main-content">Skip to main content</SkipLink>
      <ScreenReaderAnnouncer />
      
      <Header />
      <main id="main-content" className="flex-1" role="main">
        <section className="bg-muted/30 py-8 md:py-12">
          <div className="container mx-auto px-4">
            <RestaurantsHeader />

            <GlobalErrorBoundary level="component">
              <div className="mb-6">
                <EnhancedRestaurantFilters 
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  onClearFilters={clearFilters}
                />
              </div>
            </GlobalErrorBoundary>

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
      <Footer />
    </div>
  );
}
