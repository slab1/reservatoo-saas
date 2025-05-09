
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Search, MapPin, Filter, X } from "lucide-react";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant/index";
import { RestaurantCard } from "@/components/RestaurantCard";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuCheckboxItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";

// Sample cuisine types for filtering
const cuisineTypes = [
  "Italian", "Japanese", "Mexican", "American", "Indian", 
  "Chinese", "French", "Mediterranean", "Thai", "Vegetarian"
];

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

  const toggleCuisine = (cuisine: string) => {
    setSelectedCuisines(prev => 
      prev.includes(cuisine) 
        ? prev.filter(c => c !== cuisine)
        : [...prev, cuisine]
    );
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCuisines([]);
  };

  // Show error message if API call fails
  if (error) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">
          <div className="container mx-auto px-4 py-12">
            <div className="text-center p-6 bg-muted/30 rounded-lg">
              <h2 className="text-2xl font-bold mb-4">Unable to load restaurants</h2>
              <p className="text-muted-foreground mb-4">
                We encountered an error while trying to load the restaurants.
              </p>
              <Button onClick={() => window.location.reload()}>Try Again</Button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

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

            <div className="bg-background rounded-xl shadow-sm p-4 mb-8">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search restaurants, cuisines, or locations..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
                
                <div className="flex gap-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" className="gap-2">
                        <Filter className="h-4 w-4" />
                        Cuisine
                        {selectedCuisines.length > 0 && (
                          <Badge variant="secondary" className="ml-1">
                            {selectedCuisines.length}
                          </Badge>
                        )}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      {cuisineTypes.map((cuisine) => (
                        <DropdownMenuCheckboxItem
                          key={cuisine}
                          checked={selectedCuisines.includes(cuisine)}
                          onCheckedChange={() => toggleCuisine(cuisine)}
                        >
                          {cuisine}
                        </DropdownMenuCheckboxItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  
                  {(searchTerm || selectedCuisines.length > 0) && (
                    <Button variant="ghost" onClick={clearFilters} size="icon">
                      <X className="h-4 w-4" />
                      <span className="sr-only">Clear filters</span>
                    </Button>
                  )}
                </div>
              </div>
              
              {selectedCuisines.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {selectedCuisines.map(cuisine => (
                    <Badge 
                      key={cuisine} 
                      variant="secondary"
                      className="gap-1"
                    >
                      {cuisine}
                      <button 
                        onClick={() => toggleCuisine(cuisine)}
                        className="ml-1 rounded-full hover:bg-muted p-0.5"
                      >
                        <X className="h-3 w-3" />
                        <span className="sr-only">Remove {cuisine} filter</span>
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-card rounded-xl overflow-hidden shadow-sm">
                    <Skeleton className="h-48 w-full" />
                    <div className="p-5 space-y-3">
                      <Skeleton className="h-6 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredRestaurants && filteredRestaurants.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRestaurants.map((restaurant) => (
                  restaurant ? (
                    <Link to={`/restaurants/${restaurant.id}`} key={restaurant.id}>
                      <RestaurantCard restaurant={restaurant} />
                    </Link>
                  ) : null
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="bg-muted inline-flex rounded-full p-6 mb-4">
                  <Search className="h-10 w-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No restaurants found</h3>
                <p className="text-muted-foreground mb-4">
                  We couldn't find any restaurants matching your search criteria.
                </p>
                <Button onClick={clearFilters}>Clear Filters</Button>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
