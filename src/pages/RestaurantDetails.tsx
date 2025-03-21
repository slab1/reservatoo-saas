import { useParams, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BookingForm } from '@/components/BookingForm';
import { restaurantApi } from '@/api/restaurant';
import { Restaurant } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Star, MapPin, Phone, Globe, Clock, ChevronLeft, Info, MapPinned, Menu, Utensils } from 'lucide-react';


export default function RestaurantDetails() {
  const { id } = useParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchRestaurant = async () => {
      try {
        const data = await restaurantApi.getById(id!);
        setRestaurant(data);
      } catch (err) {
        setError('Failed to fetch restaurant details.');
      } finally {
        setLoading(false);
      }
    };
    const fetchRestaurants = async () => {
      try {
        const data = await restaurantApi.getAll();
        setRestaurants(data);
      } catch (err) {
        setError('Failed to fetch restaurants.');
      }
    };

    fetchRestaurant();
    fetchRestaurants();
    fetchRestaurant();
  }, [id]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>{error}</div>;
  }

  if (!restaurant) {
    return <div>Restaurant not found</div>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow pt-20">
        {/* Hero Image */}
        <div className="aspect-[5/2] md:aspect-[3/1] w-full relative overflow-hidden">
          <img
            src={restaurant.imageUrl}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-4 md:p-8 container mx-auto">
            <Link to="/restaurants" className="inline-flex items-center text-white/80 hover:text-white text-sm md:text-base mb-2">
              <ChevronLeft className="w-4 h-4 mr-1" /> Back to restaurants
            </Link>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center mb-2">
                  <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-xs font-medium mr-2">
                    {restaurant.cuisine}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-xs font-medium">
                    {`${restaurant.price}`}
                  </span>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                  {restaurant.name}
                </h1>
                <div className="flex items-center text-white/90 text-sm md:text-base">
                  <div className="flex items-center mr-4">
                    <Star className="w-4 h-4 text-yellow-400 mr-1" />
                    <span>{restaurant.rating}</span>
                  </div>
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 mr-1" />
                    <span>{restaurant.location?.[0]?.address}</span>
                  </div>
                </div>
              </div>
              <div className="w-full md:w-auto">
                <Button asChild size="lg" className="w-full md:w-auto">
                  <a href="#reservation">Reserve a table</a>
                </Button>
              </div>
            </div>
          </div>
        </div>
        {/* Content */}
        <div className="container mx-auto px-4 md:px-6 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="mb-6">
                  <TabsTrigger value="overview" className="flex items-center">
                    <Info className="mr-2 h-4 w-4" />
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="menu" className="flex items-center">
                    <Menu className="mr-2 h-4 w-4" />
                    Menu
                  </TabsTrigger>
                  <TabsTrigger value="location" className="flex items-center">
                    <MapPinned className="mr-2 h-4 w-4" />
                    Location
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="space-y-8 animate-fade-in">
                  <section>
                    <h2 className="text-2xl font-semibold mb-4">About</h2>
                    <p className="text-muted-foreground leading-relaxed">
                      {restaurant.description}
                    </p>
                  </section>
                  <section>
                    <h2 className="text-2xl font-semibold mb-4">Features</h2>
                    <div className="flex flex-wrap gap-2">
                      {Array.isArray(restaurant.features) && restaurant.features.map((feature) => (
                        <span 
                          key={feature}
                          className="text-sm rounded-full px-3 py-1 bg-secondary text-secondary-foreground"
                        >
                          {feature}
                        </span>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h2 className="text-2xl font-semibold mb-4">Opening Hours</h2>
                    <div className="space-y-3">
                      {restaurant.opening_hours.map((item, index) => (
                        <div key={index} className="flex justify-between items-center">
                          <div className="flex items-center">
                            <Clock className="w-4 h-4 mr-2 text-muted-foreground" />
                            <span className="font-medium">{item.days}</span>
                          </div>
                          <span className="text-muted-foreground">{item.hours}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </TabsContent>
                <TabsContent value="menu" className="animate-fade-in">
                  <div className="rounded-lg border p-8 text-center">
                    <Utensils className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">Menu Coming Soon</h3>
                    <p className="text-muted-foreground max-w-md mx-auto">
                      We're currently adding the menu for this restaurant. 
                      Please check back later or contact the restaurant directly for menu information.
                    </p>
                  </div>
                </TabsContent>
                <TabsContent value="location" className="animate-fade-in">
                  <div className="aspect-[16/9] bg-muted rounded-lg overflow-hidden mb-4">
                    <div className="w-full h-full flex items-center justify-center bg-accent">
                      <MapPinned className="w-12 h-12 text-muted-foreground" />
                    </div>
                  </div>
                  <div className="bg-card rounded-lg border p-4">
                    <h3 className="font-medium mb-2">Contact Information</h3>
                    <div className="space-y-2">
                      <div className="flex items-center text-sm">
                        <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
                        <span>123 Main Street, {restaurant.location?.[0]?.address}</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <Phone className="w-4 h-4 mr-2 text-muted-foreground" />
                        <span>(555) 123-4567</span>
                      </div>
                      <div className="flex items-center text-sm">
                        <Globe className="w-4 h-4 mr-2 text-muted-foreground" />
                        <a href="#" className="text-primary hover:underline">Visit website</a>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
            {/* Sidebar - Booking Form */}
            <div id="reservation" className="lg:row-start-1">
              <BookingForm restaurant={restaurant} />
            </div>
          </div>
        </div>
        {/* Similar Restaurants */}
        <section className="py-12 bg-muted/30">
          <div className="container mx-auto px-4 md:px-6">
            <h2 className="text-2xl font-bold mb-8">You Might Also Like</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {restaurants
                .filter(r => r.id !== restaurant.id && r.cuisine === restaurant.cuisine)
                .slice(0, 3)
                .map(similarRestaurant => (
                  <div 
                    key={similarRestaurant.id}
                    className="bg-card rounded-xl overflow-hidden border border-border hover:shadow-card hover:-translate-y-1 transition-all duration-300"
                  >
                    <Link to={`/restaurants/${similarRestaurant.id}`}>
                      <div className="aspect-[3/2] relative">
                        <img 
                          src={similarRestaurant.imageUrl} 
                          alt={similarRestaurant.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-3 left-3">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-background/80 backdrop-blur-sm">
                            {similarRestaurant.cuisine}
                          </span>
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="text-lg font-medium leading-tight">{similarRestaurant.name}</h3>
                          <div className="flex items-center">
                            <Star className="w-4 h-4 text-yellow-400 mr-1 flex-shrink-0" />
                            <span className="text-sm font-medium">{similarRestaurant.rating}</span>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{similarRestaurant.location?.[0]?.address} • {`${similarRestaurant.price}`}</p>
                      </div>
                    </Link>
                  </div>
                ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
