import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, MapPin, Clock, TrendingUp, Heart, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { getRestaurantHref, getBookingHref } from '@/lib/restaurantUrl';

interface Restaurant {
  id: string;
  slug?: string | null;
  name: string;
  cuisine: string;
  rating: number;
  image_url: string;
  price: string;
  distance?: string;
  estimated_wait?: string;
  recommendation_reason: string;
}

interface RecommendationProps {
  userId?: string;
  limit?: number;
}

export const SmartRecommendations: React.FC<RecommendationProps> = ({ 
  userId, 
  limit = 6 
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecommendations = useCallback(async () => {
    try {
      setLoading(true);
      
      const mockRecommendations: Restaurant[] = [
        {
          id: '1',
          slug: 'garden-bistro',
          name: 'The Garden Bistro',
          cuisine: 'Mediterranean',
          rating: 4.8,
          image_url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=300&fit=crop',
          price: '$$',
          distance: '0.8 miles',
          estimated_wait: '15-20 min',
          recommendation_reason: 'Based on your love for Mediterranean cuisine'
        },
        {
          id: '2',
          slug: 'sakura-sushi',
          name: 'Sakura Sushi',
          cuisine: 'Japanese',
          rating: 4.7,
          image_url: 'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=400&h=300&fit=crop',
          price: '$$$',
          distance: '1.2 miles',
          estimated_wait: '25-30 min',
          recommendation_reason: 'Trending in your area'
        },
        {
          id: '3',
          slug: 'mamas-kitchen',
          name: "Mama's Kitchen",
          cuisine: 'Italian',
          rating: 4.6,
          image_url: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop',
          price: '$$',
          distance: '0.5 miles',
          estimated_wait: '10-15 min',
          recommendation_reason: "Similar to restaurants you've enjoyed"
        },
        {
          id: '4',
          slug: 'spice-route',
          name: 'Spice Route',
          cuisine: 'Indian',
          rating: 4.5,
          image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&h=300&fit=crop',
          price: '$$',
          distance: '2.1 miles',
          estimated_wait: '20-25 min',
          recommendation_reason: 'New restaurant with great reviews'
        },
        {
          id: '5',
          slug: 'ocean-breeze',
          name: 'Ocean Breeze',
          cuisine: 'Seafood',
          rating: 4.9,
          image_url: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=300&fit=crop',
          price: '$$$',
          distance: '1.8 miles',
          estimated_wait: '30-35 min',
          recommendation_reason: 'Highly rated for special occasions'
        },
        {
          id: '6',
          slug: 'burger-joint',
          name: 'The Burger Joint',
          cuisine: 'American',
          rating: 4.4,
          image_url: 'https://images.unsplash.com/photo-1568909344668-6f14a07b56a0?w=400&h=300&fit=crop',
          price: '$',
          distance: '0.3 miles',
          estimated_wait: '5-10 min',
          recommendation_reason: 'Quick bite near you'
        }
      ];

      await new Promise(resolve => setTimeout(resolve, 800));
      
      setRecommendations(mockRecommendations.slice(0, limit));
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchRecommendations();
  }, [userId, fetchRecommendations]);

  const getRecommendationIcon = (reason: string) => {
    if (reason.includes('trending') || reason.includes('Trending')) {
      return <TrendingUp className="h-4 w-4 text-orange-500" aria-hidden="true" />;
    }
    if (reason.includes('love') || reason.includes('enjoyed')) {
      return <Heart className="h-4 w-4 text-red-500" aria-hidden="true" />;
    }
    return <Star className="h-4 w-4 text-yellow-500" aria-hidden="true" />;
  };

  const handleCardClick = (restaurant: Restaurant) => {
    navigate(getRestaurantHref(restaurant));
  };

  const handleBook = (e: React.MouseEvent, restaurant: Restaurant) => {
    e.stopPropagation();
    navigate(getBookingHref(restaurant));
  };

  if (loading) {
    return (
      <Card className="rounded-xl shadow-sm bg-background">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
            Recommended for You
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" role="status" aria-label="Loading recommendations">
            {Array.from({ length: limit }).map((_, index) => (
              <div key={index} className="bg-card rounded-xl overflow-hidden shadow-sm border">
                <Skeleton className="h-48 w-full rounded-none" />
                <div className="p-4 space-y-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl shadow-sm bg-background">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5 text-yellow-500" aria-hidden="true" />
          Recommended for You
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recommendations.map((restaurant) => (
            <div
              key={restaurant.id}
              className="group cursor-pointer rounded-xl overflow-hidden border bg-card shadow-sm hover:shadow-lg transition-all duration-200"
              onClick={() => handleCardClick(restaurant)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleCardClick(restaurant);
                }
              }}
              aria-label={`View ${restaurant.name}, ${restaurant.cuisine} cuisine`}
            >
              <div className="relative overflow-hidden bg-muted aspect-[4/3]">
                <OptimizedImage
                  src={restaurant.image_url}
                  alt={`${restaurant.name} restaurant`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
                <div className="absolute top-2 right-2">
                  <Badge variant="secondary" className="bg-background/90 text-foreground shadow-sm">
                    {restaurant.price}
                  </Badge>
                </div>
              </div>
              
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-primary transition-colors duration-200">
                    {restaurant.name}
                  </h3>
                  <div className="flex items-center gap-1 flex-shrink-0" aria-label={`Rating ${restaurant.rating} stars`}>
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                    <span className="text-sm font-medium">{restaurant.rating}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="capitalize">{restaurant.cuisine}</span>
                  {restaurant.distance && (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" aria-hidden="true" />
                      <span>{restaurant.distance}</span>
                    </div>
                  )}
                  {restaurant.estimated_wait && (
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      <span>{restaurant.estimated_wait}</span>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center gap-2 text-sm">
                  {getRecommendationIcon(restaurant.recommendation_reason)}
                  <span className="text-muted-foreground line-clamp-1">
                    {restaurant.recommendation_reason}
                  </span>
                </div>
                
                <Button 
                  className="w-full mt-3 rounded-xl min-h-[40px] transition-colors duration-200" 
                  onClick={(e) => handleBook(e, restaurant)}
                  variant="outline"
                  aria-label={`Book ${restaurant.name}`}
                >
                  Book Now
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
