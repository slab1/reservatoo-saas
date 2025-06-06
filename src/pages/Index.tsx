import { useEffect, useState, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { RestaurantCard } from '@/components/RestaurantCard';
import restaurantApi from '@/api/restaurant/index';
import { ChevronRight, Star, Utensils, Calendar, ThumbsUp, MapPin, Clock, Star as StarIcon, Settings, Award, Loader, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Restaurant } from '@/api/types';
import { Hero } from '@/components/Hero';
import { PersonalizedRecommendations } from '@/components/recommendations/PersonalizedRecommendations';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Card, CardContent, CardDescription, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

function StepCard({ 
  number, 
  title, 
  description, 
  icon 
}: { 
  number: number; 
  title: string; 
  description: string; 
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center p-6">
      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-6 relative">
        {icon}
        <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary text-white text-sm flex items-center justify-center font-medium">
          {number}
        </span>
      </div>
      <h3 className="text-xl font-medium mb-2">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}

function FeatureCard({ 
  icon, 
  title, 
  description 
}: { 
  icon: React.ReactNode; 
  title: string; 
  description: string;
}) {
  return (
    <div className="bg-card border border-border rounded-xl p-6 transition-all duration-300 hover:shadow-md">
      <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-medium mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm">{description}</p>
    </div>
  );
}

function CuisineCard({ 
  name, 
  image, 
  count 
}: { 
  name: string; 
  image: string; 
  count: number;
}) {
  return (
    <div className="group relative rounded-xl overflow-hidden h-64">
      <img 
        src={image} 
        alt={name} 
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
      <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
        <h3 className="text-xl font-medium mb-1">{name}</h3>
        <p className="text-sm text-white/80">{count} restaurants</p>
      </div>
    </div>
  );
}

const Index = () => {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log("Index page: Fetching restaurants");
    setLoading(true);
    setError(null);
    
    restaurantApi.getAll()
      .then((data) => {
        console.log("Index page: Restaurants fetched:", data);
        if (!data || !Array.isArray(data)) {
          console.error("Index page: Invalid restaurant data format:", data);
          setRestaurants([]);
        } else {
          console.log("Index page: Setting restaurants:", data.length);
          setRestaurants(data);
        }
      })
      .catch((err) => {
        console.error("Index page: Error fetching restaurants:", err);
        setError(err.message || "Failed to load restaurants");
      })
      .finally(() => {
        console.log("Index page: Fetch complete");
        setLoading(false);
      });
  }, []);

  // Get featured and top-rated restaurants with fallbacks
  const featuredRestaurants = restaurants?.slice(0, 3) || [];
  const topRatedRestaurants = [...(restaurants || [])].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4);

  console.log("Index page render:", {
    loading,
    restaurantsCount: restaurants.length,
    featuredCount: featuredRestaurants.length,
    topRatedCount: topRatedRestaurants.length,
    error
  });

  const cuisines = [
    { name: "Italian", image: "https://images.unsplash.com/photo-1498579150354-977475b7ea0b?q=80&w=2070", count: 42 },
    { name: "Japanese", image: "https://images.unsplash.com/photo-1580822184713-fc5400e7fe10?q=80&w=2070", count: 38 },
    { name: "Mexican", image: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?q=80&w=2070", count: 27 },
    { name: "Indian", image: "https://images.unsplash.com/photo-1585937421612-70a008356c36?q=80&w=2070", count: 24 }
  ];

  // Loading state with better UX
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Hero />
        <main className="flex-grow">
          <section className="py-16 md:py-20">
            <div className="container mx-auto px-4 md:px-6">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <Skeleton className="h-8 w-64 mb-2" />
                  <Skeleton className="h-4 w-96" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(4)].map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <Skeleton className="h-48 w-full" />
                    <div className="p-4 space-y-3">
                      <Skeleton className="h-6 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>
    );
  }

  // Error state with better UX
  if (error) {
    return (
      <div className="min-h-screen flex flex-col">
        <Hero />
        <main className="flex-grow">
          <section className="py-16 md:py-20">
            <div className="container mx-auto px-4 md:px-6 text-center">
              <Card className="max-w-md mx-auto p-6">
                <div className="flex flex-col items-center">
                  <AlertCircle className="h-12 w-12 text-yellow-500 mb-4" />
                  <CardTitle className="mb-2">Unable to Load Content</CardTitle>
                  <CardDescription className="mb-4">{error}</CardDescription>
                  <div className="flex gap-2">
                    <Button onClick={() => window.location.reload()}>Try Again</Button>
                    <Button variant="outline" onClick={() => navigate('/restaurants')}>
                      Browse Restaurants
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Hero />
      
      <main className="flex-grow">
        {/* Personalized Recommendations Section */}
        <ErrorBoundary>
          <section className="py-16 md:py-20">
            <div className="container mx-auto px-4 md:px-6">
              <Suspense fallback={<LoadingSpinner text="Loading recommendations..." />}>
                <PersonalizedRecommendations />
              </Suspense>
            </div>
          </section>
        </ErrorBoundary>
        
        {/* Featured Restaurants Section */}
        <ErrorBoundary>
          <section className="py-16 md:py-24 bg-accent/30">
            <div className="container mx-auto px-4 md:px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
                <div>
                  <h2 className="text-3xl md:text-4xl font-bold mb-3">Featured Restaurants</h2>
                  <p className="text-muted-foreground max-w-2xl">Discover our handpicked selection of exceptional dining experiences</p>
                </div>
                <Button onClick={() => navigate('/restaurants')} className="inline-flex items-center mt-4 md:mt-0 text-primary font-medium">
                  View all restaurants <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
              
              {featuredRestaurants.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {featuredRestaurants.map((restaurant, index) => (
                    restaurant ? (
                      <RestaurantCard key={restaurant.id} restaurant={restaurant} featured={index === 0} />
                    ) : null
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-muted-foreground mb-4">No restaurants available at the moment.</p>
                  <Button onClick={() => navigate('/restaurants')}>
                    Browse All Restaurants
                  </Button>
                </div>
              )}
            </div>
          </section>
        </ErrorBoundary>
        
        {/* How It Works Section */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4 md:px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-3">How It Works</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">Book your table in three simple steps and enjoy a seamless dining experience</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <StepCard number={1} title="Find a Restaurant" description="Browse restaurants by location, cuisine, or availability." icon={<Utensils className="w-6 h-6" />} />
              <StepCard number={2} title="Make a Reservation" description="Select date, time, and party size for your dining experience." icon={<Calendar className="w-6 h-6" />} />
              <StepCard number={3} title="Enjoy Your Meal" description="Receive confirmation instantly. No more waiting on hold." icon={<ThumbsUp className="w-6 h-6" />} />
            </div>
          </div>
        </section>
        
        {/* Cuisine Categories Section */}
        <section className="py-16 md:py-24 bg-muted/30">
          <div className="container mx-auto px-4 md:px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold mb-3">Explore by Cuisine</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">Discover the perfect restaurant based on your favorite cuisine</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {cuisines.map((cuisine) => (
                <CuisineCard 
                  key={cuisine.name}
                  name={cuisine.name}
                  image={cuisine.image}
                  count={cuisine.count}
                />
              ))}
            </div>
            <div className="text-center mt-10">
              <Button variant="outline" onClick={() => navigate('/restaurants')}>
                View All Cuisines
              </Button>
            </div>
          </div>
        </section>
        
        {/* About Us Section */}
        <section className="py-16 md:py-24 relative overflow-hidden">
          <div className="container mx-auto px-4 md:px-6 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <span className="inline-block text-sm font-medium px-3 py-1 rounded-full bg-primary/10 text-primary mb-4">
                  About Reservatoo
                </span>
                <h2 className="text-3xl md:text-4xl font-bold mb-6">Redefining the Restaurant Reservation Experience</h2>
                <p className="text-muted-foreground mb-6">
                  Founded in 2023, Reservatoo is on a mission to transform how diners discover and book restaurants. 
                  We believe that finding and securing a table at your favorite restaurant should be simple, 
                  transparent, and enjoyable.
                </p>
                <p className="text-muted-foreground mb-8">
                  Our platform connects food enthusiasts with their perfect dining destinations, 
                  whether they're seeking a romantic evening, a business lunch, or a casual family meal. 
                  We partner with the best restaurants to ensure quality experiences for all our users.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <Button onClick={() => navigate('/about')}>
                    Learn More
                  </Button>
                  <Button variant="outline" onClick={() => navigate('/contact')}>
                    Contact Us
                  </Button>
                </div>
              </div>
              <div className="relative">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl">
                  <img 
                    src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=2074" 
                    alt="Restaurant dining experience" 
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Stats overlay */}
                <div className="absolute -bottom-6 -left-6 bg-card border shadow-lg rounded-xl p-4 w-40">
                  <div className="flex items-center mb-2">
                    <StarIcon className="text-yellow-400 w-5 h-5 mr-2" />
                    <span className="text-2xl font-bold">4.9</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Average rating from our users</p>
                </div>
                <div className="absolute -top-6 -right-6 bg-card border shadow-lg rounded-xl p-4 w-40">
                  <div className="flex items-center mb-2">
                    <Award className="text-primary w-5 h-5 mr-2" />
                    <span className="text-2xl font-bold">15K+</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Monthly bookings</p>
                </div>
              </div>
            </div>
          </div>
        </section>
        
        {/* Features Section */}
        <section className="py-16 md:py-24 bg-card/50">
          <div className="container mx-auto px-4 md:px-6">
            <div className="text-center mb-16">
              <span className="inline-block text-sm font-medium px-3 py-1 rounded-full bg-primary/10 text-primary mb-4">
                Why Choose Us
              </span>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">The Reservatoo Difference</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                We're more than just a reservation platform - we're revolutionizing the dining experience
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <FeatureCard 
                icon={<Clock className="w-6 h-6" />}
                title="Real-time Availability"
                description="See up-to-date table availability across all restaurants without waiting for confirmation."
              />
              <FeatureCard 
                icon={<MapPin className="w-6 h-6" />}
                title="Location-based Search"
                description="Find the perfect dining spot near you with our intelligent location-based recommendations."
              />
              <FeatureCard 
                icon={<StarIcon className="w-6 h-6" />}
                title="Verified Reviews"
                description="Read honest feedback from real diners to help you make informed decisions."
              />
              <FeatureCard 
                icon={<Calendar className="w-6 h-6" />}
                title="Special Occasion Planning"
                description="Get personalized recommendations for birthdays, anniversaries, and other special events."
              />
              <FeatureCard 
                icon={<Settings className="w-6 h-6" />}
                title="Preference Matching"
                description="Our smart algorithm learns your preferences to suggest restaurants you'll love."
              />
              <FeatureCard 
                icon={<Utensils className="w-6 h-6" />}
                title="Menu Previews"
                description="Browse restaurant menus and special offerings before making your reservation."
              />
            </div>
          </div>
        </section>
        
        {/* Top-Rated Restaurants Section */}
        <section className="py-16 md:py-24 bg-muted/30">
          <div className="container mx-auto px-4 md:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
              <div>
                <div className="flex items-center space-x-2 mb-3">
                  <Star className="w-5 h-5 text-yellow-400" />
                  <h2 className="text-3xl md:text-4xl font-bold">Top-Rated Dining</h2>
                </div>
                <p className="text-muted-foreground max-w-2xl">Explore the highest-rated restaurants loved by our community</p>
              </div>
              <Button onClick={() => navigate('/restaurants')} className="inline-flex items-center mt-4 md:mt-0 text-primary font-medium">
                Explore all <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
            
            {topRatedRestaurants.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {topRatedRestaurants.map((restaurant) => (
                  <RestaurantCard key={restaurant.id} restaurant={restaurant} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">No rated restaurants available yet.</p>
                <Button onClick={() => navigate('/restaurants')}>
                  Discover Restaurants
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Index;
