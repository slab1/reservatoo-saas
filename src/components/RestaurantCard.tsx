
import React from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Star, MapPin } from "lucide-react";
import { Restaurant } from "@/api/types";

type RestaurantCardProps = {
  restaurant: Restaurant;
  featured?: boolean;
};

export const RestaurantCard: React.FC<RestaurantCardProps> = ({ restaurant, featured = false }) => {
  if (!restaurant) {
    console.error("Restaurant data is undefined or null");
    return null;
  }

  // Get the first location if available
  const firstLocation = restaurant.locations && Array.isArray(restaurant.locations) && restaurant.locations.length > 0
    ? restaurant.locations[0]
    : null;
    
  // Format address from the first location
  const address = firstLocation 
    ? `${firstLocation.city || ""}, ${firstLocation.state || ""}`
    : "Address unavailable";

  return (
    <Card className={`overflow-hidden h-full transition-all duration-300 hover:shadow-md ${featured ? 'border-primary' : ''}`}>
      <div className="relative h-48 overflow-hidden">
        <img
          src={restaurant.image_url || "/placeholder.svg"}
          alt={restaurant.name || "Restaurant"}
          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
          loading="lazy"
          onError={(e) => {
            // Fallback for broken images
            const target = e.target as HTMLImageElement;
            target.onerror = null;
            target.src = "/placeholder.svg";
          }}
        />
        {featured && (
          <Badge variant="default" className="absolute top-2 right-2">
            Featured
          </Badge>
        )}
      </div>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{restaurant.name || "Restaurant Name"}</CardTitle>
        <CardDescription className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
          <span>{address}</span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-sm line-clamp-2">
          {restaurant.description || "No description available"}
        </p>
      </CardContent>
      <CardFooter className="pt-2 flex justify-between">
        <div className="flex items-center gap-1">
          <Star className={`h-4 w-4 ${restaurant.rating ? 'text-yellow-400' : 'text-gray-300'}`} />
          <span className="font-medium">{restaurant.rating ? restaurant.rating : 'N/A'}</span>
        </div>
        <Badge variant="outline">{restaurant.cuisine || "Various Cuisine"}</Badge>
      </CardFooter>
    </Card>
  );
};
