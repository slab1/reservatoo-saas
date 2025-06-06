
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant/index";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { toast } from "sonner";
import { RestaurantFilters } from "@/components/restaurants/RestaurantFilters";
import { RestaurantList } from "@/components/restaurants/RestaurantList";
import { ErrorDisplay } from "@/components/restaurants/ErrorDisplay";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import RestaurantDetails from "./RestaurantDetails";

export default function Restaurants() {
  const { id } = useParams();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
  const [filteredRestaurants, setFilteredRestaurants] = useState<Restaurant[]>([]);

  // If we have an ID parameter, show restaurant details
  if (id) {
    return <RestaurantDetails />;
  }

  // Fetch restaurants with improved error handling
  const { data: restaurants, isLoading, error, refetch } = useQuery({
    queryKey: ["restaurants"],
    queryFn: async () => {
      try {
        console.log("Starting restaurant fetch...");
        const result = await restaurantApi.getAll();
        console.log("Restaurant API response:", result);
        
        if (!result) {
          console.error("No result returned from API");
          return [];
        }
        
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

  // Filter restaurants when data changes
  useEffect(() => {
    console.log("Restaurants data received:", restaurants);
    console.log("Current filters - Search:", searchTerm, "Cuisines:", selectedCuisines);
    
    if (!restaurants) {
      console.log("No restaurants data available");
      setFilteredRestaurants([]);
      return;
    }
    
    // Ensure restaurants is treated as an array
    const restaurantsArray = Array.isArray(restaurants) ? restaurants : [];
    console.log("Restaurant array length:", restaurantsArray.length);
    
    let filtered = [...restaurantsArray].filter(restaurant => restaurant !== null);
    console.log("Filtered non-null restaurants:", filtered.length);
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(restaurant => {
        // Safely check for name and description 
        const nameMatch = restaurant?.name?.toLowerCase?.().includes(term) || false;
        const descMatch = restaurant?.description?.toLowerCase?.().includes(term) || false;
        return nameMatch || descMatch;
      });
      console.log("After search term filter:", filtered.length);
    }
    
    // Filter by cuisine types
    if (selectedCuisines.length > 0) {
      filtered = filtered.filter(restaurant => {
        // Make sure restaurant and cuisine exist
        if (!restaurant?.cuisine) return false;
        
        // Convert cuisine string to lowercase for case-insensitive comparison
        const cuisineString = restaurant.cuisine.toLowerCase();
        
        // Check if any selected cuisine is included in the restaurant's cuisine string
        return selectedCuisines.some(cuisine => 
          cuisineString.includes(cuisine.toLowerCase())
        );
      });
      console.log("After cuisine filter:", filtered.length);
    }
    
    setFilteredRestaurants(filtered);
  }, [restaurants, searchTerm, selectedCuisines]);

  const clearFilters = () => {
    console.log("Clearing filters");
    setSearchTerm("");
    setSelectedCuisines([]);
  };

  const handleRetry = () => {
    refetch();
  };

  console.log("Restaurants page render:", {
    isLoading,
    restaurantsCount: restaurants?.length,
    filteredCount: filteredRestaurants.length,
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

            <RestaurantFilters 
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              selectedCuisines={selectedCuisines}
              setSelectedCuisines={setSelectedCuisines}
            />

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
              <RestaurantList 
                isLoading={false}
                restaurants={filteredRestaurants}
                clearFilters={clearFilters}
              />
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
