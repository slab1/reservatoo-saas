
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { enhancedRestaurantApi, RestaurantFilters } from "@/api/restaurant/enhanced";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { toast } from "sonner";
import { EnhancedRestaurantFilters } from "@/components/restaurants/EnhancedRestaurantFilters";
import { RestaurantList } from "@/components/restaurants/RestaurantList";
import { ErrorDisplay } from "@/components/restaurants/ErrorDisplay";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { CustomPagination } from "@/components/ui/pagination";
import { usePagination } from "@/hooks/use-pagination";
import { useInfiniteScroll } from "@/hooks/use-infinite-scroll";
import { Button } from "@/components/ui/button";
import { LayoutGrid, List } from "lucide-react";
import RestaurantDetails from "./RestaurantDetails";

const ITEMS_PER_PAGE = 12;

export default function Restaurants() {
  const { id } = useParams();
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

  const handleFiltersChange = (newFilters: RestaurantFilters) => {
    console.log("Filters changed:", newFilters);
    setFilters(newFilters);
    goToPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    console.log("Clearing filters");
    setFilters({});
    goToPage(1);
  };

  const handleRetry = () => {
    refetch();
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
      <Header />
      <main className="flex-1">
        <section className="bg-muted/30 py-12">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto mb-12">
              <h1 className="text-4xl font-display font-bold mb-4">Discover Restaurants</h1>
              <p className="text-xl text-muted-foreground">
                Find and book the perfect restaurant for any occasion
              </p>
            </div>

            {/* Enhanced Filters */}
            <EnhancedRestaurantFilters 
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onClearFilters={clearFilters}
            />

            {/* View Controls */}
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-4">
                <span className="text-sm text-muted-foreground">
                  {restaurantData?.totalCount || 0} restaurants found
                </span>
                
                <div className="flex items-center gap-2">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('list')}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Scroll mode:</span>
                <Button
                  variant={useInfiniteScrollMode ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setUseInfiniteScrollMode(!useInfiniteScrollMode)}
                >
                  {useInfiniteScrollMode ? 'Infinite' : 'Pagination'}
                </Button>
              </div>
            </div>

            {/* Results */}
            {isLoading ? (
              <div className="container mx-auto px-4 py-12">
                <LoadingSpinner size="lg" text="Loading restaurants..." />
              </div>
            ) : error ? (
              <div className="container mx-auto px-4 py-12">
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
                />

                {/* Pagination or Loading Indicator */}
                {!useInfiniteScrollMode && totalPages > 1 && (
                  <CustomPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={goToPage}
                    className="mt-8"
                  />
                )}

                {useInfiniteScrollMode && isFetching && (
                  <div className="flex justify-center py-8">
                    <LoadingSpinner text="Loading more restaurants..." />
                  </div>
                )}

                {useInfiniteScrollMode && !hasNextPage && restaurantData?.restaurants && restaurantData.restaurants.length > 0 && (
                  <div className="text-center py-8 text-muted-foreground">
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
