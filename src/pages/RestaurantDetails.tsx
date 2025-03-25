import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookingForm } from "@/components/BookingForm";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Restaurant, MenuItem, RestaurantLocation } from "@/api/types";
import restaurantApi from "@/api/restaurant";
import { MapPin, Phone, Mail, Clock, Star, DollarSign, Utensils, Image } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export default function RestaurantDetails() {
  const { id } = useParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [locations, setLocations] = useState<RestaurantLocation[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    async function fetchRestaurantDetails() {
      if (!id) return;
      
      try {
<<<<<<< HEAD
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
=======
        const restaurantData = await restaurantApi.getById(id);
        setRestaurant(restaurantData);
        
        // Set locations from the restaurant data
        if (restaurantData.locations) {
          setLocations(restaurantData.locations);
        }
        
        // Extract menu items from the menu categories
        const allMenuItems: MenuItem[] = [];
        if (restaurantData.menuCategories) {
          restaurantData.menuCategories.forEach(category => {
            if (category.menu_items) {
              allMenuItems.push(...category.menu_items);
            }
          });
        }
        setMenuItems(allMenuItems);
        
      } catch (error) {
        console.error("Error fetching restaurant details:", error);
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
      } finally {
        setLoading(false);
      }
    }

<<<<<<< HEAD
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
=======
    fetchRestaurantDetails();
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
  }, [id]);

  if (loading) {
    return (
      <div>
        <Header />
        <div className="container mx-auto py-20 text-center">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-1/3 mx-auto mb-4"></div>
            <div className="h-4 bg-muted rounded w-1/4 mx-auto"></div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div>
        <Header />
        <div className="container mx-auto py-20 text-center">
          <h1 className="text-3xl font-bold">Restaurant not found</h1>
          <p className="mt-4">The restaurant you're looking for doesn't exist.</p>
          <Button asChild className="mt-6">
            <Link to="/restaurants">View All Restaurants</Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  const { name, description, image_url, cuisine, price, rating, features } = restaurant;

  const formatFeatures = (features: string | undefined) => {
    if (!features) return [];
    try {
      if (typeof features === 'string') {
        if (features.startsWith('[') || features.startsWith('{')) {
          // Try parsing as JSON if it looks like a JSON string
          return JSON.parse(features);
        }
        // Otherwise, split by commas if it's a simple string
        return features.split(',').map(f => f.trim());
      }
      return features;
    } catch (e) {
      // If parsing fails, just return as an array of one string
      return [features];
    }
  };

  const displayFeatures = formatFeatures(features as string);
  const hasFeatures = Array.isArray(displayFeatures) ? displayFeatures.length > 0 : !!displayFeatures;

  return (
    <div>
      <Header />
      <main className="container mx-auto py-6">
        <div className="relative h-96 w-full rounded-lg overflow-hidden mb-8">
          <img
            src={image_url || "https://placehold.co/1200x400?text=No+Image+Available"}
            alt={name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col justify-end p-6">
            <h1 className="text-3xl md:text-4xl font-bold text-white">{name}</h1>
            <div className="flex flex-wrap gap-2 mt-2">
              {cuisine && (
                <span className="bg-primary/70 text-white text-sm px-2 py-1 rounded flex items-center">
                  <Utensils className="h-3 w-3 mr-1" />
                  {cuisine}
                </span>
              )}
              {price && (
                <span className="bg-primary/70 text-white text-sm px-2 py-1 rounded flex items-center">
                  <DollarSign className="h-3 w-3 mr-1" />
                  {price}
                </span>
              )}
              {rating && (
                <span className="bg-primary/70 text-white text-sm px-2 py-1 rounded flex items-center">
                  <Star className="h-3 w-3 mr-1" fill="currentColor" />
                  {rating.toFixed(1)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="w-full grid grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="menu">Menu</TabsTrigger>
                <TabsTrigger value="locations">Locations</TabsTrigger>
                <TabsTrigger value="gallery">Gallery</TabsTrigger>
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
                          <Card key={item.id} className="overflow-hidden">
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
                    {locations.length === 0 ? (
                      <p className="text-muted-foreground text-center py-4">
                        No locations available yet.
                      </p>
                    ) : (
                      <div className="space-y-6">
                        {locations.map((location) => (
                          <div key={location.id} className="space-y-3 pb-6 border-b last:border-0">
                            <h3 className="font-semibold text-lg">
                              {location.city} Location
                            </h3>
                            <div className="flex flex-col space-y-2">
                              <div className="flex items-start">
                                <MapPin className="h-5 w-5 mr-2 mt-0.5 text-muted-foreground" />
                                <span>
                                  {location.address}, {location.city}, {location.state} {location.zip}
                                </span>
                              </div>
                              <div className="flex items-center">
                                <Phone className="h-5 w-5 mr-2 text-muted-foreground" />
                                <span>{location.phone}</span>
                              </div>
                              {location.email && (
                                <div className="flex items-center">
                                  <Mail className="h-5 w-5 mr-2 text-muted-foreground" />
                                  <span>{location.email}</span>
                                </div>
                              )}
                              {location.operating_hours && (
                                <div className="flex items-start">
                                  <Clock className="h-5 w-5 mr-2 mt-0.5 text-muted-foreground" />
                                  <div>
                                    {Object.entries(location.operating_hours).map(([day, hours]) => (
                                      <div key={day} className="grid grid-cols-2">
                                        <span className="font-medium capitalize">{day}:</span>
                                        <span>{hours}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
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
                    {!restaurant.gallery || restaurant.gallery.length === 0 ? (
                      <div className="text-center py-10 text-muted-foreground">
                        <Image className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                        <p>No gallery images available.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {restaurant.gallery.map((image) => (
                          <div key={image.id} className="relative rounded-md overflow-hidden border border-border">
                            <img 
                              src={image.url} 
                              alt={image.caption || "Restaurant gallery image"} 
                              className="w-full h-56 object-cover"
                            />
                            {image.caption && (
                              <div className="p-2 text-sm">
                                {image.caption}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          <div>
            <Card>
              <CardHeader>
                <CardTitle>Make a Reservation</CardTitle>
              </CardHeader>
              <CardContent>
                <BookingForm restaurantId={id} locations={locations} />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
