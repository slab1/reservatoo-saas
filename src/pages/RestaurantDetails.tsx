
import { useParams, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BookingForm } from '@/components/BookingForm';
import restaurantApi from '@/api/restaurant';
import { Restaurant } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Star, 
  MapPin, 
  Phone, 
  Globe, 
  Clock, 
  ChevronLeft, 
  Info, 
  MapPinned, 
  Menu as MenuIcon, 
  Utensils,
  Image as ImageIcon
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function RestaurantDetails() {
  const { id } = useParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchRestaurant = async () => {
      try {
        const data = await restaurantApi.getById(id!);
        setRestaurant({
          ...data,
          admin_id: data.admin_id || "", 
          features: Array.isArray(data.features) 
            ? data.features 
            : typeof data.features === 'string' 
              ? JSON.parse(data.features) 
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

    fetchRestaurant();
  }, [id]);

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (error) {
    return <div className="flex items-center justify-center min-h-screen text-red-500">{error}</div>;
  }

  if (!restaurant) {
    return <div className="flex items-center justify-center min-h-screen">Restaurant not found</div>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-grow pt-20">
        <div className="aspect-[5/2] md:aspect-[3/1] w-full relative overflow-hidden">
          <img
            src={restaurant.image_url || 'https://placehold.co/1200x400/e2e8f0/64748b?text=Restaurant+Image'}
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
                    <span>{restaurant.rating || "No ratings yet"}</span>
                  </div>
                  {restaurant.locations && restaurant.locations.length > 0 && (
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 mr-1" />
                      <span>{restaurant.locations[0].address}, {restaurant.locations[0].city}</span>
                    </div>
                  )}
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
                    <MenuIcon className="mr-2 h-4 w-4" />
                    Menu
                  </TabsTrigger>
                  <TabsTrigger value="location" className="flex items-center">
                    <MapPinned className="mr-2 h-4 w-4" />
                    Location
                  </TabsTrigger>
                  <TabsTrigger value="gallery" className="flex items-center">
                    <ImageIcon className="mr-2 h-4 w-4" />
                    Gallery
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="overview">
                  <div className="space-y-4">
                    <h2 className="text-2xl font-bold">About {restaurant.name}</h2>
                    <p className="text-gray-700">{restaurant.description || "No description available."}</p>
                    
                    {restaurant.features && restaurant.features.length > 0 && (
                      <div>
                        <h3 className="text-xl font-semibold mb-2">Features</h3>
                        <ul className="grid grid-cols-2 gap-2">
                          {Array.isArray(restaurant.features) ? 
                            restaurant.features.map((feature, index) => (
                              <li key={index} className="flex items-center">
                                <CheckIcon className="mr-2 h-4 w-4 text-green-500" />
                                {feature}
                              </li>
                            )) : 
                            <li>No features listed</li>
                          }
                        </ul>
                      </div>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="menu">
                  <div className="space-y-6">
                    <h2 className="text-2xl font-bold">Menu</h2>
                    
                    {restaurant.menuCategories && restaurant.menuCategories.length > 0 ? (
                      restaurant.menuCategories.map(category => (
                        <div key={category.id} className="space-y-4">
                          <h3 className="text-xl font-semibold border-b pb-2">{category.name}</h3>
                          {category.menu_items && category.menu_items.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {category.menu_items.map(item => (
                                <Card key={item.id}>
                                  <CardContent className="p-4">
                                    <div className="flex justify-between">
                                      <div>
                                        <h4 className="font-semibold">{item.name}</h4>
                                        <p className="text-sm text-gray-600">{item.description}</p>
                                      </div>
                                      <p className="font-semibold">${item.price}</p>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                          ) : (
                            <p>No items in this category</p>
                          )}
                        </div>
                      ))
                    ) : (
                      <p>No menu available for this restaurant</p>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="location">
                  <div className="space-y-6">
                    <h2 className="text-2xl font-bold">Locations</h2>
                    
                    {restaurant.locations && restaurant.locations.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {restaurant.locations.map(location => (
                          <Card key={location.id}>
                            <CardContent className="p-4">
                              <h3 className="font-semibold text-lg mb-2">{location.city} Location</h3>
                              <div className="space-y-2">
                                <div className="flex items-start">
                                  <MapPin className="h-5 w-5 mr-2 mt-0.5 text-gray-500" />
                                  <span>
                                    {location.address}, {location.city}, {location.state} {location.zip}
                                  </span>
                                </div>
                                <div className="flex items-center">
                                  <Phone className="h-5 w-5 mr-2 text-gray-500" />
                                  <span>{location.phone}</span>
                                </div>
                                {location.email && (
                                  <div className="flex items-center">
                                    <Globe className="h-5 w-5 mr-2 text-gray-500" />
                                    <span>{location.email}</span>
                                  </div>
                                )}
                                {location.operating_hours && (
                                  <div className="flex items-start">
                                    <Clock className="h-5 w-5 mr-2 mt-0.5 text-gray-500" />
                                    <div>
                                      <h4 className="font-medium">Hours:</h4>
                                      <ul className="text-sm">
                                        {Object.entries(location.operating_hours).map(([day, hours]) => (
                                          <li key={day}>{day}: {hours}</li>
                                        ))}
                                      </ul>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    ) : (
                      <p>No locations available for this restaurant</p>
                    )}
                  </div>
                </TabsContent>
                
                <TabsContent value="gallery">
                  <div className="space-y-6">
                    <h2 className="text-2xl font-bold">Gallery</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {restaurant.gallery ? (
                        Array.isArray(restaurant.gallery) ? 
                          restaurant.gallery.map((image, index) => (
                            <div key={index} className="aspect-square overflow-hidden rounded-md">
                              <img 
                                src={image.url} 
                                alt={image.caption || `Gallery image ${index + 1}`} 
                                className="w-full h-full object-cover transition-transform hover:scale-105"
                              />
                            </div>
                          )) : 
                          <p>No gallery images available</p>
                      ) : (
                        <p>No gallery images available for this restaurant</p>
                      )}
                    </div>
                  </div>
                </TabsContent>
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

// Helper component for the check icon
function CheckIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      {...props}
    >
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  );
}
