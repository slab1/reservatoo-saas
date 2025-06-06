
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, Clock, DollarSign } from "lucide-react";
import { Restaurant } from "@/api/types";
import { cn } from "@/lib/utils";

interface RestaurantCardProps {
  restaurant: Restaurant;
  viewMode?: 'grid' | 'list';
  featured?: boolean;
}

export function RestaurantCard({ restaurant, viewMode = 'grid', featured = false }: RestaurantCardProps) {
  const isListView = viewMode === 'list';

  return (
    <Card className={cn(
      "overflow-hidden transition-all duration-300 hover:shadow-lg group",
      isListView && "flex",
      featured && "ring-2 ring-primary"
    )}>
      <div className={cn(
        "relative overflow-hidden",
        isListView ? "w-48 flex-shrink-0" : "aspect-video"
      )}>
        <img
          src={restaurant.image_url || "/placeholder.svg"}
          alt={restaurant.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {restaurant.price && (
          <Badge 
            variant="secondary" 
            className="absolute top-2 left-2 flex items-center gap-1"
          >
            <DollarSign className="h-3 w-3" />
            {restaurant.price}
          </Badge>
        )}
      </div>
      
      <CardContent className={cn(
        "p-4 flex-1",
        isListView && "flex flex-col justify-between"
      )}>
        <div className="space-y-2">
          <div className="flex items-start justify-between">
            <h3 className={cn(
              "font-semibold transition-colors group-hover:text-primary",
              isListView ? "text-lg" : "text-xl"
            )}>
              {restaurant.name}
            </h3>
            {restaurant.rating && (
              <div className="flex items-center gap-1 text-sm">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="font-medium">{restaurant.rating}</span>
              </div>
            )}
          </div>
          
          {restaurant.description && (
            <p className={cn(
              "text-muted-foreground line-clamp-2",
              isListView ? "text-sm" : ""
            )}>
              {restaurant.description}
            </p>
          )}
          
          <div className="flex flex-wrap gap-2">
            {restaurant.cuisine && (
              <Badge variant="outline" className="text-xs">
                {restaurant.cuisine}
              </Badge>
            )}
          </div>
        </div>
        
        {restaurant.locations && restaurant.locations.length > 0 && (
          <div className={cn(
            "flex items-center gap-4 text-sm text-muted-foreground",
            isListView ? "mt-2" : "mt-4"
          )}>
            <div className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              <span>
                {restaurant.locations[0].city}, {restaurant.locations[0].state}
              </span>
            </div>
            
            {restaurant.locations[0].operating_hours && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>Open now</span>
              </div>
            )}
          </div>
        )}
        
        {restaurant.features && typeof restaurant.features === 'string' && (
          <div className={cn(
            "flex flex-wrap gap-1",
            isListView ? "mt-2" : "mt-3"
          )}>
            {restaurant.features.split(',').slice(0, 3).map((feature, index) => (
              <Badge key={index} variant="secondary" className="text-xs">
                {feature.trim()}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
