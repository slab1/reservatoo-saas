
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { recommendationService } from '@/services/recommendationService';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronRight, Star, Award } from 'lucide-react';

interface RecommendationItem {
  id: string;
  score: number;
  type: 'restaurant' | 'chef' | 'cuisine';
  name: string;
  image?: string;
  description?: string;
}

interface PersonalizedRecommendationsProps {
  className?: string;
  limit?: number;
}

export function PersonalizedRecommendations({ className, limit = 4 }: PersonalizedRecommendationsProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRecommendations() {
      setLoading(true);
      try {
        if (user) {
          const userRecommendations = await recommendationService.getUserRecommendations(user.id, limit);
          setRecommendations(userRecommendations);
        } else {
          const popularItems = await recommendationService.getPopularItems(limit);
          setRecommendations(popularItems);
        }
      } catch (error) {
        console.error('Error fetching recommendations:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchRecommendations();
  }, [user, limit]);

  const handleItemClick = (item: RecommendationItem) => {
    if (item.type === 'restaurant') {
      navigate(`/restaurants/${item.id}`);
    } else if (item.type === 'chef') {
      navigate(`/chefs-warehouse?selected=${item.id}`);
    }
  };

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Recommendations</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(limit)].map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-48 w-full" />
              <CardHeader className="p-4 pb-2">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full" />
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (recommendations.length === 0) {
    return null; // Don't show section if no recommendations
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold flex items-center">
          <Award className="mr-2 h-5 w-5 text-primary" />
          {user ? 'Personalized Recommendations' : 'Popular Recommendations'}
        </h2>
        <Button variant="link" onClick={() => navigate('/restaurants')}>
          Explore more <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {recommendations.map((item) => (
          <Card 
            key={item.id} 
            className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
            onClick={() => handleItemClick(item)}
          >
            <div className="relative h-48 w-full bg-muted">
              {item.image ? (
                <img 
                  src={item.image} 
                  alt={item.name} 
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-primary/10">
                  <span className="text-primary text-4xl font-bold">{item.name.charAt(0)}</span>
                </div>
              )}
              <div className="absolute top-2 right-2 bg-background rounded-md px-2 py-1 text-sm font-medium flex items-center shadow-sm">
                <Star className="h-3.5 w-3.5 mr-1 text-yellow-500 fill-yellow-500" />
                {Math.round(item.score) / 10}/10
              </div>
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent h-12" />
            </div>
            <CardHeader className="p-4 pb-2">
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg">{item.name}</CardTitle>
                <span 
                  className={`text-xs px-2 py-1 rounded-full ${
                    item.type === 'restaurant' 
                      ? 'bg-blue-100 text-blue-800' 
                      : 'bg-purple-100 text-purple-800'
                  }`}
                >
                  {item.type === 'restaurant' ? 'Restaurant' : 'Chef'}
                </span>
              </div>
              <CardDescription className="line-clamp-2">
                {item.description}
              </CardDescription>
            </CardHeader>
            <CardFooter className="p-4 pt-0">
              <Button variant="ghost" size="sm" className="ml-auto">
                View Details
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
