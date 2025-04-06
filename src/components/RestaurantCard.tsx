
import { Link } from 'react-router-dom';
import { Star, MapPin, ChevronRight } from 'lucide-react';
import { Restaurant } from '@/api/types';
import { cn } from '@/lib/utils';

interface RestaurantCardProps {
  restaurant: Restaurant;
  featured?: boolean;
}

export function RestaurantCard({ restaurant, featured = false }: RestaurantCardProps) {
  // Make sure restaurant is not null or undefined
  if (!restaurant) {
    console.error("Restaurant is null or undefined");
    return null;
  }
  
  // Safely access properties with fallbacks
  const locations = Array.isArray(restaurant.locations) ? restaurant.locations : [];
  const firstLocation = locations[0] || {};
  const address = firstLocation.address || "No location available";
  const imageUrl = restaurant.image_url || "/placeholder.svg";
  const restaurantFeatures = Array.isArray(restaurant.features) ? 
    restaurant.features : 
    (typeof restaurant.features === 'string' ? 
      (restaurant.features ? restaurant.features.split(',') : []) : []);

  return (
    <Link 
      to={`/restaurants/${restaurant.id}`}
      className={cn(
        "group block rounded-xl overflow-hidden bg-card border border-border transition-all duration-300",
        "hover:shadow-card hover:-translate-y-1",
        featured ? "md:col-span-2 lg:col-span-2" : ""
      )}
    >
      <div className={cn(
        "grid gap-4",
        featured ? "md:grid-cols-2" : "grid-cols-1"
      )}>
        <div className="aspect-[4/3] relative overflow-hidden">
          <img 
            src={imageUrl}
            alt={restaurant.name || "Restaurant"}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            onError={(e) => {
              // Fallback to placeholder if image fails to load
              (e.target as HTMLImageElement).src = "/placeholder.svg";
            }}
          />
          <div className="absolute top-3 left-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-background/80 backdrop-blur-sm">
              {restaurant.cuisine || "Restaurant"}
            </span>
          </div>
          {featured && (
            <div className="absolute top-3 right-3">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/90 text-white backdrop-blur-sm">
                Featured
              </span>
            </div>
          )}
        </div>
        
        <div className="p-4 md:p-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="text-lg font-bold leading-tight">{restaurant.name || "Unnamed Restaurant"}</h3>
            <div className="flex items-center">
              <Star className="w-4 h-4 text-yellow-400 mr-1 flex-shrink-0" />
              <span className="text-sm font-medium">{restaurant.rating || "N/A"}</span>
            </div>
          </div>
          
          <div className="flex items-center text-muted-foreground text-sm mb-3">
            <MapPin className="w-3.5 h-3.5 mr-1 flex-shrink-0" />
            <span>{address}</span>
            <span className="mx-2">•</span>
            <span>{restaurant.price || "$"}</span>
          </div>
          
          <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
            {restaurant.description || "No description available"}
          </p>
          
          {featured && restaurantFeatures && restaurantFeatures.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {restaurantFeatures.slice(0, 3).map((feature, index) => (
                <span 
                  key={index}
                  className="text-xs rounded-full px-2.5 py-0.5 bg-secondary text-secondary-foreground"
                >
                  {String(feature)}
                </span>
              ))}
              
              {restaurantFeatures.length > 3 && (
                <span className="text-xs rounded-full px-2.5 py-0.5 bg-secondary text-secondary-foreground">
                  +{restaurantFeatures.length - 3} more
                </span>
              )}
            </div>
          )}
          
          <div className="mt-auto flex items-center text-sm font-medium text-primary">
            View details
            <ChevronRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>
    </Link>
  );
}
