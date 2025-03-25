
import { useParams, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BookingForm } from '@/components/BookingForm';
import restaurantApi from '@/api/restaurant';
import { Restaurant } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Star, MapPin, Phone, Globe, Clock, ChevronLeft, Info, MapPinned, Menu, Utensils } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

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
        setRestaurant({
          ...data,
          admin_id: data.admin_id || "", 
          features:Array.isArray(data.features)
            ? data.features
            : typeof data.features === 'string'
              ? (() => {
                  try {
                    return JSON.parse(data.features);
                  } catch (e) {
                    // Fallback: if the string is not valid JSON, assume it's a comma‐separated list.
                    return data.features.split(',').map((s) => s.trim());
                  }
                })()
              : [],
          opening_hours: Array.isArray(data.opening_hours) 
            ? data.opening_hours 
            : typeof data.opening_hours === 'string' 
              ? JSON.parse(data.opening_hours) 
              : [],
        });
      } catch (err) {
        setError('Failed to fetch restaurant details.');
      } finally {
        setLoading(false);
      }
    };

    const fetchRestaurants = async () => {
      try {
        const data = await restaurantApi.getAll();
        const formattedData = data.map((restaurant: Restaurant) => ({
          ...restaurant,
          admin_id: restaurant.admin_id || "",
          features:Array.isArray(restaurant.features)
            ? restaurant.features
            : typeof restaurant.features === 'string'
              ? (() => {
                  try {
                    return JSON.parse(restaurant.features);
                  } catch (e) {
                    // Fallback: if the string is not valid JSON, assume it's a comma‐separated list.
                    return restaurant.features.split(',').map((s) => s.trim());
                  }
                })()
              : [],
          opening_hours: Array.isArray(restaurant.opening_hours) 
            ? restaurant.opening_hours 
            : typeof restaurant.opening_hours === 'string' 
              ? JSON.parse(restaurant.opening_hours as string) 
              : [],
        }));
        setRestaurants(formattedData);
      } catch (err) {
        setError('Failed to fetch restaurants.');
      }
    };

    fetchRestaurant();
    fetchRestaurants();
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
        <div className="aspect-[5/2] md:aspect-[3/1] w-full relative overflow-hidden">
          <img
            src={restaurant.image_url}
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
                    <span>{restaurant.locations?.[0]?.address}</span>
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
        <div className="container mx-auto px-4 md:px-6 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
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
              </Tabs>
            </div>
            <div id="reservation" className="lg:row-start-1">
              <BookingForm restaurant={restaurant} />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
