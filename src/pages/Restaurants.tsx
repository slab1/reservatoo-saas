
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { optimizedRestaurantApi } from "@/api/restaurant/optimized";
import { RestaurantFilters } from "@/api/restaurant/enhanced";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { toast } from "sonner";
import { EnhancedRestaurantFilters } from "@/components/restaurants/EnhancedRestaurantFilters";
import { RestaurantList } from "@/components/restaurants/RestaurantList";
import { ErrorDisplay } from "@/components/restaurants/ErrorDisplay";
import { EnhancedLoadingSpinner } from "@/components/ui/enhanced-loading-spinner";
import { CustomPagination } from "@/components/ui/pagination";
import { usePagination } from "@/hooks/use-pagination";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { useScreenReader } from "@/hooks/use-screen-reader";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { LayoutGrid, List, Map } from "lucide-react";
import { SkipLink } from "@/components/accessibility/SkipLink";
import { GlobalErrorBoundary } from "@/components/ErrorBoundary/GlobalErrorBoundary";
import { performanceUtils } from "@/utils/performance";
import { RestaurantsMap } from "@/components/maps/RestaurantsMap";
import { MapboxTokenInput } from "@/components/maps/MapboxTokenInput";
import RestaurantDetails from "./RestaurantDetails";

const ITEMS_PER_PAGE = 12;

export default function Restaurants() {
  // Router hooks
  const { id } = useParams();
  const navigate = useNavigate();

  // Custom hooks
  const isMobile = useIsMobile();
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
    goToPreviousPage,
    hasNextPage,
    hasPreviousPage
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

  // Render methods with error boundaries
  const renderViewControls = () => (
    <GlobalErrorBoundary level="component">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="text-sm text-muted-foreground" aria-live="polite" role="status">
              {restaurantData?.totalCount || 0} restaurants found
            </div>
            <div className="flex items-center gap-2" role="group" aria-label="View options">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleViewModeChange('grid')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                {!isMobile && <span className="ml-2">Grid</span>}
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleViewModeChange('list')}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
              >
                <List className="h-4 w-4" aria-hidden="true" />
                {!isMobile && <span className="ml-2">List</span>}
              </Button>
              <Button
                variant={viewMode === 'map' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleViewModeChange('map')}
                aria-label="Map view"
                aria-pressed={viewMode === 'map'}
              >
                <Map className="h-4 w-4" aria-hidden="true" />
                {!isMobile && <span className="ml-2">Map</span>}
              </Button>
            </div>
          </div>
          {viewMode !== 'map' && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Scroll mode:</span>
              <Button
                variant={useInfiniteScrollMode ? 'default' : 'outline'}
                size="sm"
                onClick={() => setUseInfiniteScrollMode(!useInfiniteScrollMode)}
                aria-label={`Switch to ${useInfiniteScrollMode ? 'pagination' : 'infinite scroll'} mode`}
              >
                {useInfiniteScrollMode ? 'Infinite' : 'Pagination'}
              </Button>
            </div>
          )}
        </div>
      </div>
    </GlobalErrorBoundary>
  );

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="container mx-auto px-4 py-12" role="status" aria-label="Loading restaurants">
          <EnhancedLoadingSpinner 
            size="lg" 
            text="Loading restaurants..." 
            variant="default"
          />
        </div>
      );
    }

    if (error) {
      return (
        <div className="container mx-auto px-4 py-12" role="alert">
          <ErrorDisplay 
            message={error instanceof Error ? error.message : "Unable to load restaurants"}
            onRetry={handleRetry}
          />
        </div>
      );
    }

    return (
      <GlobalErrorBoundary level="component">
        <div className="space-y-6">
          {viewMode === 'map' ? (
            <div className="space-y-4">
              <MapboxTokenInput onTokenSet={handleMapboxToken} />
              {mapboxToken && (
                <RestaurantsMap 
                  restaurants={restaurantData?.restaurants || []}
                  onRestaurantClick={(restaurant) => handleRestaurantClick(restaurant.id, restaurant.name)}
                  height="600px"
                />
              )}
            </div>
          ) : (
            <>
              <RestaurantList 
                isLoading={false}
                restaurants={restaurantData?.restaurants || []}
                clearFilters={clearFilters}
                viewMode={viewMode as 'grid' | 'list'}
                onRestaurantClick={handleRestaurantClick}
              />

              {!useInfiniteScrollMode && totalPages > 1 && (
                <nav aria-label="Restaurant pages navigation" className="mt-8">
                  <CustomPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={goToPage}
                    className="mt-8"
                  />
                </nav>
              )}

              {useInfiniteScrollMode && isFetching && (
                <div className="flex justify-center py-8" role="status" aria-label="Loading more restaurants">
                  <EnhancedLoadingSpinner 
                    text="Loading more restaurants..." 
                    variant="default"
                  />
                </div>
              )}

              {useInfiniteScrollMode && !hasNextPage && restaurantData?.restaurants?.length > 0 && (
                <div className="text-center py-8 text-muted-foreground" role="status">
                  You've reached the end of the results
                </div>
              )}
            </>
          )}
        </div>
      </GlobalErrorBoundary>
    );
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink href="#main-content">Skip to main content</SkipLink>
      <ScreenReaderAnnouncer />
      
      <Header />
      <main id="main-content" className="flex-1" role="main">
        <section className="bg-muted/30 py-8 md:py-12">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-8 md:mb-12">
              <h1 className="text-3xl md:text-4xl font-display font-bold mb-4">
                Discover Restaurants
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground">
                Find and book the perfect restaurant for any occasion
              </p>
            </div>

            <GlobalErrorBoundary level="component">
              <div className="mb-6">
                <EnhancedRestaurantFilters 
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  onClearFilters={clearFilters}
                />
              </div>
            </GlobalErrorBoundary>

            {renderViewControls()}
            {renderContent()}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
