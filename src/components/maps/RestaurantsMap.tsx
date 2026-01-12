
import { Restaurant } from '@/api/types';
import { FreeMap } from './FreeMap';

interface RestaurantsMapProps {
  restaurants: Restaurant[];
  onRestaurantClick?: (restaurant: Restaurant) => void;
  height?: string;
}

export function RestaurantsMap({ 
  restaurants, 
  onRestaurantClick, 
  height = '400px' 
}: RestaurantsMapProps) {
  return (
    <FreeMap 
      restaurants={restaurants} 
      height={height}
      onRestaurantClick={onRestaurantClick}
      zoom={12}
    />
  );
}
