import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, MapPin, Clock, DollarSign } from "lucide-react";
import { Restaurant } from "@/api/types";
import { cn } from "@/lib/utils";
import { useKeyboardNavigation } from "@/hooks/use-keyboard-navigation";
import { FocusOutline } from "@/components/accessibility/FocusOutline";

interface RestaurantCardProps {
  restaurant: Restaurant;
  viewMode?: 'grid' | 'list';
  featured?: boolean;
  onClick?: () => void;
}

export function RestaurantCard({
  restaurant,
  viewMode = 'grid',
  featured = false,
  onClick,
}: RestaurantCardProps) {
  const isListView = viewMode === 'list';

  useKeyboardNavigation({
    onEnter: onClick,
    onSpace: onClick,
  });

  // Parse features: support string, array, or fallback to empty array
  let featuresArray: string[] = [];
  if (Array.isArray(restaurant.features)) {
    featuresArray = restaurant.features
      .map((f) => (typeof f === "string" ? f.trim() : ""))
      .filter(Boolean);
  } else if (typeof restaurant.features === "string") {
    featuresArray = restaurant.features
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean);
  }

  // Defensive: locations
  const hasLocation =
    Array.isArray(restaurant.locations) && restaurant.locations.length > 0;
  const location = hasLocation ? restaurant.locations[0] : null;

  return (
    <FocusOutline>
      <Card
        className={cn(
          "overflow-hidden transition-all duration-300 hover:shadow-lg group cursor-pointer",
          "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
          isListView && "flex",
          featured && "ring-2 ring-primary"
        )}
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick?.();
          }
        }}
        tabIndex={0}
        role="button"
        aria-label={`View details for ${restaurant.name}${restaurant.cuisine ? `, ${restaurant.cuisine} cuisine` : ""}${restaurant.rating ? `, rated ${restaurant.rating} stars` : ""}`}
      >
        <div
          className={cn(
            "relative overflow-hidden",
            isListView ? "w-48 flex-shrink-0" : "aspect-video"
          )}
        >
          <img
            src={restaurant.image_url || "/placeholder.svg"}
            alt={`${restaurant.name} restaurant interior`}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
          {restaurant.price && (
            <Badge
              variant="secondary"
              className="absolute top-2 left-2 flex items-center gap-1"
              aria-label={`Price range: ${restaurant.price}`}
            >
              <DollarSign className="h-3 w-3" aria-hidden="true" />
              <span>{restaurant.price}</span>
            </Badge>
          )}
        </div>

        <CardContent
          className={cn(
            "p-4 flex-1",
            isListView && "flex flex-col justify-between"
          )}
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3
                className={cn(
                  "font-semibold transition-colors group-hover:text-primary line-clamp-2",
                  isListView ? "text-lg" : "text-xl"
                )}
              >
                {restaurant.name}
              </h3>
              {restaurant.rating !== undefined && restaurant.rating !== null && (
                <div
                  className="flex items-center gap-1 text-sm flex-shrink-0"
                  aria-label={`Rating: ${restaurant.rating} out of 5 stars`}
                >
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                  <span className="font-medium">{restaurant.rating}</span>
                </div>
              )}
            </div>

            {restaurant.description && (
              <p
                className={cn(
                  "text-muted-foreground line-clamp-2",
                  isListView ? "text-sm" : ""
                )}
              >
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

          {location && (
            <div
              className={cn(
                "flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-muted-foreground",
                isListView ? "mt-2" : "mt-4"
              )}
            >
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                <span>
                  {location.city}
                  {location.state ? `, ${location.state}` : ""}
                </span>
              </div>

              {location.operating_hours && (
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                  <span>Open now</span>
                </div>
              )}
            </div>
          )}

          {featuresArray.length > 0 && (
            <div
              className={cn(
                "flex flex-wrap gap-1",
                isListView ? "mt-2" : "mt-3"
              )}
            >
              {featuresArray.slice(0, 3).map((feature, index) => (
                <Badge key={index} variant="secondary" className="text-xs">
                  {feature}
                </Badge>
              ))}
              {featuresArray.length > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{featuresArray.length - 3} more
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </FocusOutline>
  );
}