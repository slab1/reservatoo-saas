
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant/index";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { toast } from "sonner";
import { RestaurantFilters } from "@/components/restaurants/RestaurantFilters";
import { RestaurantList } from "@/components/restaurants/RestaurantList";
import { ErrorDisplay } from "@/components/restaurants/ErrorDisplay";

export default function Restaurants() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
  const [filteredRestaurants, setFilteredRestaurants] = useState<Restaurant[]>([]);

  const { data: restaurants, isLoading, error } = useQuery({
    queryKey: ["restaurants"],
    queryFn: restaurantApi.getAll,
    meta: {
      onError: (err: Error) => {
        console.error("Error fetching restaurants:", err);
        toast.error("Failed to load restaurants. Please try again later.");
      }
    }
  });

  useEffect(() => {
    console.log("Restaurants data received:", restaurants);
    if (!restaurants) {
      setFilteredRestaurants([]);
      return;
    }
    
    // Ensure restaurants is treated as an array
    const restaurantsArray = Array.isArray(restaurants) ? restaurants : [];
    
    let filtered = [...restaurantsArray];
    
    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(restaurant => 
        (restaurant?.name?.toLowerCase()?.includes(term) || false) || 
        (restaurant?.description?.toLowerCase()?.includes(term) || false)
      );
    }
    
    // Filter by cuisine types
    if (selectedCuisines.length > 0) {
      filtered = filtered.filter(restaurant => {
        if (!restaurant?.cuisine) return false;
        const cuisineString = restaurant.cuisine.toLowerCase();
        return selectedCuisines.some(cuisine => 
          cuisineString.includes(cuisine.toLowerCase())
        );
      });
    }
    
    setFilteredRestaurants(filtered);
  }, [restaurants, searchTerm, selectedCuisines]);

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCuisines([]);
  };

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

            {error ? (
              <div className="container mx-auto px-4 py-12">
                <ErrorDisplay />
              </div>
            ) : (
              <RestaurantList 
                isLoading={isLoading}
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
