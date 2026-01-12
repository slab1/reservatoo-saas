import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingForm } from "@/components/BookingForm";
import { Restaurant, MenuItem, RestaurantLocation } from "@/api/types";
import restaurantApi from "@/api/restaurant";
import { MapPin, Phone, Mail, Clock, Star, DollarSign, Utensils, Image, CalendarRange, Users, Search, ArrowLeft } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { RestaurantGalleryCarousel } from "@/components/RestaurantGalleryCarousel";
import { RestaurantLocationMap } from "@/components/maps/RestaurantLocationMap";
import { MapboxTokenInput } from "@/components/maps/MapboxTokenInput";
import { RestaurantSearch } from "@/components/RestaurantSearch";
import { PersonalizedRecommendations } from "@/components/recommendations/PersonalizedRecommendations";
import { Skeleton } from "@/components/ui/skeleton";

export default function RestaurantDetails() {
  const { id } = useParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [mapboxToken, setMapboxToken] = useState<string | null>(null);

  useEffect(() => {
    async function fetchRestaurantDetails() {
      if (!id) return;
      
      try {
        setLoading(true);
        
        // Try to fetch by ID first if it looks like a UUID
        let restaurantData = null;
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        
        if (uuidRegex.test(id)) {
          restaurantData = await restaurantApi.getById(id);
        }
        
        // If not found by ID or not a UUID, try by slug
        if (!restaurantData) {
          restaurantData = await restaurantApi.getBySlug(id);
        }

        if (restaurantData) {
          setRestaurant(restaurantData);
          
          if (restaurantData.locations) {
            setLocations(restaurantData.locations);
          }
          
          const allMenuItems: MenuItem[] = [];
          if (restaurantData.menuCategories) {
            restaurantData.menuCategories.forEach(category => {
              const items = category.menu_items || category.items;
              if (items) {
                allMenuItems.push(...items);
              }
            });
          }
          setMenuItems(allMenuItems);
        }
        
      } catch (error) {
        console.error("Error fetching restaurant details:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchRestaurantDetails();
  }, [id]);

  const handleMapboxToken = (token: string) => {
    setMapboxToken(token);
  };

  if (loading) {
    return (
      <main className="container mx-auto py-20 text-center">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-1/3 mx-auto mb-4"></div>
          <div className="h-4 bg-muted rounded w-1/4 mx-auto"></div>
        </div>
      </main>
    );
  }

  if (!restaurant) {
    return (
      <main className="container mx-auto py-20 px-4">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center p-4 bg-muted rounded-full mb-4">
              <Utensils className="h-12 w-12 text-muted-foreground" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Restaurant Not Found</h1>
            <p className="text-muted-foreground text-lg max-w-md mx-auto">
              We couldn't find the restaurant you're looking for. It might have been moved, renamed, or is currently unavailable.
            </p>
            <div className="flex justify-center gap-4">
              <Button asChild variant="outline">
                <Link to="/restaurants">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Restaurants
                </Link>
              </Button>
              <Button asChild>
                <Link to="/">
                  Home Page
                </Link>
              </Button>
            </div>
          </div>

          <Card className="border-dashed">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Discover other options
              </CardTitle>
              <CardDescription>
                Search for your favorite cuisine or location to find a new dining experience.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RestaurantSearch />
            </CardContent>
          </Card>

          <div className="pt-8">
            <PersonalizedRecommendations />
          </div>
        </div>
      </main>
    );
  }

  const { name, description, image_url, cuisine, price, rating, features } = restaurant;

  const formatFeatures = (features: string | undefined) => {
    if (!features) return [];
    try {
      if (typeof features === 'string') {
        if (features.startsWith('[') || features.startsWith('{')) {
          return JSON.parse(features);
        }
        return features.split(',').map(f => f.trim());
      }
      return features;
    } catch (e) {
      return [features];
    }
  };

  const displayFeatures = formatFeatures(features as string);
  const hasFeatures = Array.isArray(displayFeatures) ? displayFeatures.length > 0 : !!displayFeatures;

  return (
    <main className="container mx-auto py-6 px-4">
      {/* Hero section */}
      <div className="relative h-72 md:h-96 w-full rounded-xl overflow-hidden mb-8">
        <img
          src={image_url || "https://placehold.co/1200x400?text=No+Image+Available"}
          alt={name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col justify-end p-6">
          <div className="max-w-4xl">
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">{name}</h1>
            <div className="flex flex-wrap gap-2 mb-3">
              {cuisine && (
                <span className="bg-primary/70 text-white text-sm px-2 py-1 rounded-full flex items-center">
                  <Utensils className="h-3 w-3 mr-1" />
                  {cuisine}
                </span>
              )}
              {price && (
                <span className="bg-primary/70 text-white text-sm px-2 py-1 rounded-full flex items-center">
                  <DollarSign className="h-3 w-3 mr-1" />
                  {price}
                </span>
              )}
              {rating && (
                <span className="bg-primary/70 text-white text-sm px-2 py-1 rounded-full flex items-center">
                  <Star className="h-3 w-3 mr-1" fill="currentColor" />
                  {rating.toFixed(1)}
                </span>
              )}
            </div>
            <p className="text-white/90 text-sm md:text-base line-clamp-2 max-w-2xl">
              {description}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-4">
              <TabsTrigger value="overview" className="flex items-center gap-1.5">
                <Utensils className="h-4 w-4" /> Overview
              </TabsTrigger>
              <TabsTrigger value="menu" className="flex items-center gap-1.5">
                <DollarSign className="h-4 w-4" /> Menu
              </TabsTrigger>
              <TabsTrigger value="locations" className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> Locations
              </TabsTrigger>
              <TabsTrigger value="gallery" className="flex items-center gap-1.5">
                <Image className="h-4 w-4" /> Gallery
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>About {name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <p className="text-muted-foreground">{description}</p>
                  
                  {hasFeatures && (
                    <div>
                      <h3 className="font-semibold mb-2">Features</h3>
                      <div className="flex flex-wrap gap-2">
                        {Array.isArray(displayFeatures) ? (
                          displayFeatures.map((feature, index) => (
                            <span key={index} className="bg-muted px-3 py-1 rounded-full text-sm">
                              {feature}
                            </span>
                          ))
                        ) : (
                          <span className="bg-muted px-3 py-1 rounded-full text-sm">
                            {String(displayFeatures)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="menu" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Menu</CardTitle>
                  <CardDescription>What we have to offer</CardDescription>
                </CardHeader>
                <CardContent>
                  {menuItems.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      No menu items available yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {menuItems.map((item) => (
                        <Card key={item.id} className="overflow-hidden hover:shadow-md transition-all">
                          {item.image_url && (
                            <div className="h-36">
                              <img
                                src={item.image_url}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <h3 className="font-semibold">{item.name}</h3>
                                {item.description && (
                                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                                    {item.description}
                                  </p>
                                )}
                              </div>
                              <span className="font-semibold">
                                {formatCurrency(item.price)}
                              </span>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="locations" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Locations</CardTitle>
                  <CardDescription>Visit us at one of our locations</CardDescription>
                </CardHeader>
                <CardContent>
                  <MapboxTokenInput onTokenSet={handleMapboxToken} />
                  
                  {locations.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      No locations available yet.
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {locations.map((location) => {
                        // Parse address from JSONB (can be object or string)
                        const addressObj = (location.address as unknown) as Record<string, string> | null;
                        const street = addressObj?.street || '';
                        const city = addressObj?.city || '';
                        const state = addressObj?.state || '';
                        const zip = addressObj?.zip || '';
                        
                        // Parse contact_info from JSONB
                        const loc = location as unknown as Record<string, unknown>;
                        const contactInfo = loc.contact_info as Record<string, string> | null;
                        const phone = contactInfo?.phone || '';
                        const email = contactInfo?.email || '';
                        
                        return (
                        <div key={location.id} className="space-y-4 pb-6 border-b last:border-0">
                          <h3 className="font-semibold text-lg">
                            {city} Location
                          </h3>
                          
                          {mapboxToken && (
                            <div className="mb-4">
                              <RestaurantLocationMap 
                                location={location} 
                                height="250px"
                                showPopup={true}
                              />
                            </div>
                          )}
                          
                          <div className="flex flex-col space-y-2">
                            <div className="flex items-start">
                              <MapPin className="h-5 w-5 mr-2 mt-0.5 text-muted-foreground" />
                              <span>
                                {street}{street && city ? ', ' : ''}{city}{(city || street) && state ? ', ' : ''}{state} {zip}
                              </span>
                            </div>
                            {phone && (
                              <div className="flex items-center">
                                <Phone className="h-5 w-5 mr-2 text-muted-foreground" />
                                <a href={`tel:${phone}`} className="text-blue-600 hover:text-blue-800">
                                  {phone}
                                </a>
                              </div>
                            )}
                            {email && (
                              <div className="flex items-center">
                                <Mail className="h-5 w-5 mr-2 text-muted-foreground" />
                                <a href={`mailto:${email}`} className="text-blue-600 hover:text-blue-800">
                                  {email}
                                </a>
                              </div>
                            )}
                            {location.operating_hours && (
                              <div className="flex items-start">
                                <Clock className="h-5 w-5 mr-2 mt-0.5 text-muted-foreground" />
                                <div>
                                  {Object.entries(location.operating_hours).map(([day, hours]) => (
                                    <div key={day} className="grid grid-cols-2">
                                      <span className="font-medium capitalize">{day}:</span>
                                      <span>{String(hours)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="gallery" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Gallery</CardTitle>
                  <CardDescription>Images of our restaurant</CardDescription>
                </CardHeader>
                <CardContent>
                  <RestaurantGalleryCarousel 
                    images={restaurant.gallery || []} 
                    fallbackImage={image_url || "https://placehold.co/1200x800?text=No+Images+Available"}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div>
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle>Make a Reservation</CardTitle>
              <CardDescription>Book your table now</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/40 rounded-lg p-4 mb-4 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-sm">
                  <CalendarRange className="h-4 w-4 text-primary" />
                  <span>Tables available today</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4 text-primary" />
                  <span>For parties up to 8 people</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-primary" />
                  <span>Usually responds within 10 minutes</span>
                </div>
              </div>
              
              <BookingForm restaurant={restaurant} />
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
