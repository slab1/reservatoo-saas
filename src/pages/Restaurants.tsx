
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { enhancedRestaurantApi, RestaurantFilters } from "@/api/restaurant/enhanced";
import { Header } roimport { Footer } from "@/components/Footer";
import { toast } from "sonner";
import { EnhancedRestaurantFilters } from "@/components/restaurants/EnhancedRestaurantFilters";
import { RestaurantList } from "@/components/restaurants/RestaurantList";
import { ErrorDisplay } from "@/components/restaurants/ErrorDisplay";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { CustomPagination } from "@/components/ui/pagination";
import { usePagination } from "@/hooks/use-pagination";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { useScreenReader } from "@/hooks/use-screen-reader";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { LayoutGrid, List } from "lucide-react";
import { SkipLink } from "@/components/accessibility/SkipLink";
import RestaurantDetails from "./RestaurantDetails";

const ITEMS_PER_PAGE = 12;

export default function Restaurants() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { announce, ScreenReaderAnnouncer } = useScreenReader();
  
  const [filters, setFilters] = useState<RestaurantFilters>({});
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [useInfiniteScrollMode, setUseInfiniteScrollMode] = useState(false);

  // If we have an ID parameter, show restaurant details
  if (id) {
    return <RestaurantDetails />;
  }

  // Pagination logic
  const {
    data: restaurantData,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ["restaurants-paginated", filters],
    queryFn: async () => {
      try {
        console.log("Fetching restaurants with filters:", filters);
        const result = await enhancedRestaurantApi.getPaginated(1, ITEMS_PER_PAGE, filters);
        console.log("Restaurant API response:", result);
        return result;
      } catch (err) {
        console.error("Error in restaurant query function:", err);
        toast.error("Failed to load restaurants. Please try again.");
        throw err;
      }
    },
    retry: 2,
    retryDelay: 1000,
  });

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

  // Infinite scroll logic
  const { isFetching } = useInfiniteScroll({
    hasNextPage: hasNextPage && useInfiniteScrollMode,
    fetchNextPage: goToNextPage,
    isLoading,
  });

  // Update query when page changes
  useEffect(() => {
    if (currentPage > 1) {
      refetch();
    }
  }, [currentPage, refetch]);

  // Announce results to screen readers
  useEffect(() => {
    if (restaurantData?.totalCount !== undefined) {
      announce(`${restaurantData.totalCount} restaurants found`);
    }
  }, [restaurantData?.totalCount, announce]);

  const handleFiltersChange = (newFilters: RestaurantFilters) => {
    console.log("Filters changed:", newFilters);
    setFilters(newFilters);
    goToPage(1); // Reset to first page when filters change
    announce("Filters updated, searching for restaurants");
  };

  const clearFilters = () => {
    console.log("Clearing filters");
    setFilters({});
    goToPage(1);
    announce("Filters cleared");
  };

  const handleRetry = () => {
    refetch();
    announce("Retrying to load restaurants");
  };

  const handleViewModeChange = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    announce(`View changed to ${mode} layout`);
  };

  const handleRestaurantClick = (restaurantId: string, restaurantName: string) => {
    navigate(`/restaurants/${restaurantId}`);
    announce(`Navigating to ${restaurantName} details`);
  };

  console.log("Restaurants page render:", {
    isLoading,
    restaurantsCount: restaurantData?.restaurants?.length,
    totalCount: restaurantData?.totalCount,
    currentPage,
    totalPages,
    error
  });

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

            {/* Enhanced Filters */}
            <div className="mb-6">
              <EnhancedRestaurantFilters 
                filters={filters}
                onFiltersChange={handleFiltersChange}
                onClearFilters={clearFilters}
              />
            </div>

            {/* View Controls */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div 
                  className="text-sm text-muted-foreground"
                  aria-live="polite"
                  role="status"
                >
                  {restaurantData?.totalCount || 0} restaurants found
                </div>
                
                <div 
                  className="flex items-center gap-2"
                  role="group" 
                  aria-label="View options"
                >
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
                </div>
              </div>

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
            </div>

            {/* Results */}
            {isLoading ? (
              <div className="container mx-auto px-4 py-12" role="status" aria-label="Loading restaurants">
                <LoadingSpinner size="lg" text="Loading restaurants..." />
              </div>
            ) : error ? (
              <div className="container mx-auto px-4 py-12" role="alert">
                <ErrorDisplay 
                  message={error instanceof Error ? error.message : "Unable to load restaurants"}
                  onRetry={handleRetry}
                />
              </div>
            ) : (
              <div className="space-y-6">
                <RestaurantList 
                  isLoading={false}
                  restaurants={restaurantData?.restaurants || []}
                  clearFilters={clearFilters}
                  viewMode={viewMode}
                  onRestaurantClick={handleRestaurantClick}
                />

                {/* Pagination or Loading Indicator */}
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
                    <LoadingSpinner text="Loading more restaurants..." />
                  </div>
                )}

                {useInfiniteScrollMode && !hasNextPage && restaurantData?.restaurants && restaurantData.restaurants.length > 0 && (
                  <div className="text-center py-8 text-muted-foreground" role="status">
                    You've reached the end of the results
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
