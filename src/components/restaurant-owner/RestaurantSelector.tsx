
import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogTrigger
} from "@/components/ui/dialog";
import { Restaurant } from "@/api/types";
import { RestaurantNavCard } from "./RestaurantNavCard";
import { ChevronDown, Plus, Search } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface RestaurantSelectorProps {
  restaurants: Restaurant[];
  selectedRestaurantId: string;
  onRestaurantChange: (restaurantId: string) => void;
}

export function RestaurantSelector({ 
  restaurants, 
  selectedRestaurantId, 
  onRestaurantChange 
}: RestaurantSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filteredRestaurants, setFilteredRestaurants] = useState<Restaurant[]>([]);

  // Get the currently selected restaurant
  const selectedRestaurant = restaurants.find(r => r.id === selectedRestaurantId);

  // Filter restaurants based on search term
  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredRestaurants(restaurants);
      return;
    }
    
    const filtered = restaurants.filter(restaurant => 
      restaurant.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredRestaurants(filtered);
  }, [searchTerm, restaurants]);

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          className="justify-between w-full md:w-auto min-w-[200px]"
        >
          {selectedRestaurant ? selectedRestaurant.name : "Select Restaurant"}
          <ChevronDown className="ml-2 h-4 w-4" />
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Select Restaurant</DialogTitle>
        </DialogHeader>
        
        <div className="relative mb-4">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search restaurants..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <ScrollArea className="h-[400px] pr-4">
          {filteredRestaurants.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No restaurants found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredRestaurants.map((restaurant) => (
                <RestaurantNavCard
                  key={restaurant.id}
                  restaurant={restaurant}
                  onSelectRestaurant={(id) => {
                    onRestaurantChange(id);
                    setDialogOpen(false);
                  }}
                />
              ))}
            </div>
          )}
        </ScrollArea>
        
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="outline" onClick={() => setDialogOpen(false)}>
            Cancel
          </Button>
          <Button>
            <Plus className="mr-1 h-4 w-4" />
            Add New Restaurant
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
