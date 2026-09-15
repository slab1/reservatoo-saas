
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Restaurant } from "@/api/types";
import { Store } from "lucide-react";

interface RestaurantSelectorProps {
  restaurants: Restaurant[];
  selectedRestaurant: Restaurant | null;
  onSelect: (restaurant: Restaurant) => void;
}

export const RestaurantSelector = ({ 
  restaurants, 
  selectedRestaurant, 
  onSelect 
}: RestaurantSelectorProps) => {
  if (restaurants.length <= 1) return null;

  // Many restaurants → dropdown is more usable than wrapping buttons
  if (restaurants.length > 3) {
    return (
      <div className="w-full sm:w-64">
        <label htmlFor="restaurant-selector" className="sr-only">Select restaurant</label>
        <Select
          value={selectedRestaurant?.id || ""}
          onValueChange={(val) => {
            const found = restaurants.find(r => r.id === val);
            if (found) onSelect(found);
          }}
        >
          <SelectTrigger id="restaurant-selector" aria-label="Select restaurant">
            <Store className="mr-2 h-4 w-4 text-muted-foreground shrink-0" aria-hidden="true" />
            <SelectValue placeholder="Select restaurant" />
          </SelectTrigger>
          <SelectContent>
            {restaurants.map((restaurant) => (
              <SelectItem key={restaurant.id} value={restaurant.id}>
                {restaurant.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <div className="flex gap-2 flex-wrap" role="group" aria-label="Select restaurant">
      {restaurants.map((restaurant) => (
        <Button
          key={restaurant.id}
          variant={selectedRestaurant?.id === restaurant.id ? "default" : "outline"}
          size="sm"
          onClick={() => onSelect(restaurant)}
          aria-pressed={selectedRestaurant?.id === restaurant.id}
          className="min-h-[36px]"
        >
          {restaurant.name}
        </Button>
      ))}
    </div>
  );
};
