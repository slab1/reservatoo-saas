
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { optimizedRestaurantApi } from "@/api/restaurant/optimized";
import { MainLayout } from "@/components/layout/MainLayout";
import { AdvancedSearchFilters } from "@/components/search/AdvancedSearchFilters";
import { RestaurantList } from "@/components/restaurants/RestaurantList";
import { ErrorDisplay } from "@/components/restaurants/ErrorDisplay";
import { EnhancedLoadingSpinner } from "@/components/ui/enhanced-loading-spinner";
import { CustomPagination } from "@/components/ui/pagination";
import { usePagination } from "@/hooks/use-pagination";
import { Button } from "@/components/ui/button";
import { LayoutGrid, List, Map, SlidersHorizontal } from "lucide-react";
import { RestaurantFilters } from "@/api/restaurant/enhanced";
import { useAuth } from "@/hooks/use-auth";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const ITEMS_PER_PAGE = 12;

export default function EnhancedRestaurants() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<RestaurantFilters>({});
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'map'>('grid');
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const { user } = useAuth();
  const { favoriteIds, isLoading: isLoadingFavorites } = useFavoriteIds(user?.id);
  const isMobile = useIsMobile();

  const {
    currentPage,
    goToPage,
  } = usePagination({
    totalItems: 0, // Placeholder, will be updated by query
    itemsPerPage: ITEMS_PER_PAGE,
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
    queryKey: ["restaurants-enhanced", apiFilters, currentPage],
    queryFn: async () => {
      return await optimizedRestaurantApi.getPaginatedWithCache(currentPage, ITEMS_PER_PAGE, apiFilters);
    },
    enabled: !(filters.favoritesOnly && user && isLoadingFavorites),
    retry: 2,
    retryDelay: 1000,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const {
    totalPages,
  } = usePagination({
    totalItems: restaurantData?.totalCount || 0,
    itemsPerPage: ITEMS_PER_PAGE,
    initialPage: currentPage,
  });

  const handleFiltersChange = (newFilters: RestaurantFilters) => {
    setFilters(newFilters);
    goToPage(1);
    if (isMobile) {
      setIsFilterSheetOpen(false);
    }
  };

  const handleClearFilters = () => {
    setFilters({});
    goToPage(1);
    if (isMobile) {
      setIsFilterSheetOpen(false);
    }
  };

  const handleRestaurantClick = (restaurantId: string, restaurantName: string) => {
    navigate(`/restaurants/${restaurantId}`);
  };

  const handleRetry = () => {
    refetch();
  };

  const isContentLoading = isLoading || (filters.favoritesOnly && user && isLoadingFavorites);

  const renderContent = () => {
    if (isContentLoading) {
      return (
        <div className="container mx-auto px-4 py-12">
          <EnhancedLoadingSpinner 
            size="lg" 
            text={isLoadingFavorites ? "Loading your favorites..." : "Finding perfect restaurants..."} 
            variant="default"
          />
        </div>
      );
    }

    if (error) {
      return (
        <div className="container mx-auto px-4 py-12">
          <ErrorDisplay 
            message={error instanceof Error ? error.message : "Unable to load restaurants"}
            onRetry={handleRetry}
          />
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="text-sm text-muted-foreground">
            {restaurantData?.totalCount || 0} restaurants found
          </div>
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
            <Button
              variant={viewMode === 'map' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('map')}
            >
              <Map className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {viewMode === 'map' ? (
          <div className="h-96 bg-muted rounded-lg flex items-center justify-center">
            <p className="text-muted-foreground">Map view coming soon...</p>
          </div>
        ) : (
          <RestaurantList 
            isLoading={false}
            restaurants={restaurantData?.restaurants || []}
            clearFilters={handleClearFilters}
            viewMode={viewMode as 'grid' | 'list'}
            onRestaurantClick={handleRestaurantClick}
          />
        )}

        {totalPages > 1 && (
          <CustomPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={goToPage}
            className="mt-8"
          />
        )}
      </div>
    );
  };

  return (
    <MainLayout>
      <section className="py-8 md:py-12">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-8">
            <h1 className="text-3xl md:text-4xl font-display font-bold mb-4">
              Discover Amazing Restaurants
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground">
              Find and book the perfect dining experience with our advanced search
            </p>
          </div>

          <div className="mb-8">
             {isMobile ? (
              <Sheet open={isFilterSheetOpen} onOpenChange={setIsFilterSheetOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="w-full flex items-center justify-center gap-2">
                    <SlidersHorizontal className="h-4 w-4" />
                    <span>Advanced Search</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-full sm:max-w-xs">
                  <SheetHeader>
                    <SheetTitle>Advanced Search</SheetTitle>
                  </SheetHeader>
                  <div className="py-4">
                    <AdvancedSearchFilters 
                      onFiltersChange={handleFiltersChange}
                      onClearFilters={handleClearFilters}
                    />
                  </div>
                </SheetContent>
              </Sheet>
            ) : (
              <AdvancedSearchFilters 
                onFiltersChange={handleFiltersChange}
                onClearFilters={handleClearFilters}
              />
            )}
          </div>

          {renderContent()}
        </div>
      </section>
    </MainLayout>
  );
}
