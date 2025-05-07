
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { recommendationService } from '@/services/recommendationService';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronRight, Star, Award, Heart, Share, ExternalLink } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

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
  const { toast } = useToast();
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    async function fetchRecommendations() {
      setLoading(true);
      try {
        if (user) {
          const userRecommendations = await recommendationService.getUserRecommendations(user.id, limit);
          setRecommendations(userRecommendations);
          
          // In a real app, we would fetch user favorites from the database
          const savedFavorites = localStorage.getItem(`favorites-${user.id}`);
          if (savedFavorites) {
            setFavorites(JSON.parse(savedFavorites));
          }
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

  const toggleFavorite = (e: React.MouseEvent, itemId: string) => {
    e.stopPropagation(); // Prevent card click
    
    let updatedFavorites: string[];
    
    if (favorites.includes(itemId)) {
      updatedFavorites = favorites.filter(id => id !== itemId);
      toast({
        title: "Removed from favorites",
        description: "Item has been removed from your favorites",
        duration: 2000,
      });
    } else {
      updatedFavorites = [...favorites, itemId];
      toast({
        title: "Added to favorites",
        description: "Item has been added to your favorites",
        duration: 2000,
      });
    }
    
    setFavorites(updatedFavorites);
    
    if (user) {
      localStorage.setItem(`favorites-${user.id}`, JSON.stringify(updatedFavorites));
      // In a real app, we'd also update the database
    }
  };

  const handleShare = (e: React.MouseEvent, item: RecommendationItem) => {
    e.stopPropagation(); // Prevent card click
    
    // In a real app, this would open a share dialog
    const shareText = `Check out ${item.name} on Restaurant Booking App!`;
    
    if (navigator.share) {
      navigator.share({
        title: item.name,
        text: shareText,
        url: window.location.origin + (item.type === 'restaurant' ? `/restaurants/${item.id}` : `/chefs-warehouse?selected=${item.id}`),
      }).catch(err => console.error('Error sharing:', err));
    } else {
      toast({
        title: "Share Link Copied!",
        description: "Link has been copied to clipboard",
        duration: 2000,
      });
      
      // Fallback to copy to clipboard
      navigator.clipboard.writeText(shareText + ' ' + window.location.origin);
    }
  };

  const handleExploreMore = () => {
    navigate('/restaurants');
    toast({
      title: "Exploring more options",
      description: "Browsing all available restaurants",
      duration: 2000,
    });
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
        <Button variant="link" onClick={handleExploreMore}>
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
              <div className="absolute top-2 left-2 flex space-x-1">
                <Button 
                  size="icon" 
                  variant="secondary" 
                  className="h-8 w-8 rounded-full bg-background/80 hover:bg-background"
                  onClick={(e) => toggleFavorite(e, item.id)}
                >
                  <Heart 
                    className={`h-4 w-4 ${favorites.includes(item.id) ? 'fill-red-500 text-red-500' : 'text-muted-foreground'}`} 
                  />
                </Button>
                <Button 
                  size="icon" 
                  variant="secondary" 
                  className="h-8 w-8 rounded-full bg-background/80 hover:bg-background"
                  onClick={(e) => handleShare(e, item)}
                >
                  <Share className="h-4 w-4 text-muted-foreground" />
                </Button>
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
              <Button variant="ghost" size="sm" className="ml-auto gap-1">
                View Details <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
