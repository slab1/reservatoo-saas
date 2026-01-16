import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MultistepBookingForm from "@/components/booking/MultistepBookingForm";
import { SpecialEventBooking } from "@/components/booking/SpecialEventBooking";
import { CalendarDays, Users, CalendarClock, Search, ArrowLeft, Utensils } from "lucide-react";
import { RestaurantSearch } from "@/components/RestaurantSearch";
import { PersonalizedRecommendations } from "@/components/recommendations/PersonalizedRecommendations";

export default function Booking() {
  const { restaurantId: paramId } = useParams<{ restaurantId: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>("regular");

  useEffect(() => {
    const fetchRestaurant = async () => {
      try {
        if (paramId) {
          setLoading(true);
          
          // Try to fetch by ID first if it looks like a UUID
          let data = null;
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          
          if (uuidRegex.test(paramId)) {
            data = await restaurantApi.getById(paramId);
          }
          
          // If not found by ID or not a UUID, try by slug
          if (!data) {
            data = await restaurantApi.getBySlug(paramId);
          }
          
          setRestaurant(data);
        }
      } catch (error) {
        console.error("Error fetching restaurant:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurant();
  }, [paramId]);

  if (loading) {
    return (
      <div className="container mx-auto py-10 px-4">
        <div className="max-w-6xl mx-auto">
          <Skeleton className="h-12 w-64 mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2">
              <Skeleton className="h-96 w-full" />
            </div>
            <div>
              <Skeleton className="h-96 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="container mx-auto py-10 px-4">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center p-4 bg-muted rounded-full mb-4">
              <Utensils className="h-12 w-12 text-muted-foreground" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight">Restaurant Not Found</h2>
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
                Find another restaurant
              </CardTitle>
              <CardDescription>
                Search for your favorite cuisine or location to find a new dining experience.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RestaurantSearch />
            </CardContent>
          </Card>

          <div className="pt-4">
            <PersonalizedRecommendations />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Popular Cuisines</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {["Italian", "Japanese", "Mexican", "French", "Indian"].map((cuisine) => (
                  <Button key={cuisine} variant="secondary" size="sm" asChild>
                    <Link to={`/restaurants?cuisine=${cuisine.toLowerCase()}`}>
                      {cuisine}
                    </Link>
                  </Button>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Need Help?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  If you think this is a mistake, please contact our support team or check our help center.
                </p>
                <Button variant="link" asChild className="p-0 h-auto">
                  <Link to="/help">Visit Help Center</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const locationId = restaurant.locations?.[0]?.id || restaurant.id;
  const restaurantId = restaurant.id;
  const restaurantName = restaurant.name;

  // Standardized address formatting
  const formatAddress = (loc: any) => {
    if (!loc) return "Location Available";
    const address = loc.address as any;
    if (typeof address === 'object') {
      const parts = [
        address?.street || address?.address || loc.address,
        address?.city || loc.city,
        address?.state || loc.state,
        address?.zip_code || loc.zip_code
      ].filter(Boolean);
      return parts.join(', ') || "Location Available";
    }
    const parts = [loc.address, loc.city, loc.state, loc.zip_code].filter(Boolean);
    return parts.join(', ') || "Location Available";
  };

  const getShortAddress = (loc: any) => {
    if (!loc) return "Location Available";
    const address = loc.address as any;
    const city = typeof address === 'object' ? address?.city : loc.city;
    const state = typeof address === 'object' ? address?.state : loc.state;
    return city ? `${city}${state ? `, ${state}` : ''}` : "Location Available";
  };

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">{restaurant.name}</h1>
          <p className="text-muted-foreground">
            {restaurant.cuisine} • {restaurant.price} •{" "}
            {getShortAddress(restaurant.locations?.[0])}
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="regular" className="flex items-center">
              <CalendarDays className="h-4 w-4 mr-2" />
              Regular Reservation
            </TabsTrigger>
            <TabsTrigger value="special" className="flex items-center">
              <Users className="h-4 w-4 mr-2" />
              Special Event
            </TabsTrigger>
            <TabsTrigger value="recurring" className="flex items-center">
              <CalendarClock className="h-4 w-4 mr-2" />
              Recurring Booking
              <Badge variant="secondary" className="ml-2 text-[10px] h-4 px-1 uppercase">Soon</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="regular">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-2 space-y-6">
                <div className="aspect-[16/9] overflow-hidden rounded-lg bg-muted">
                  <img
                    src={restaurant.image_url || "/placeholder.svg"}
                    alt={restaurant.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                <div>
                  <h2 className="text-2xl font-semibold mb-2">About {restaurant.name}</h2>
                  <p className="text-muted-foreground mb-4">
                    {restaurant.description || "Experience the finest dining experience at our restaurant."}
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-lg font-medium mb-1">Cuisine</h3>
                      <p>{restaurant.cuisine || "Various"}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-1">Price Range</h3>
                      <p>{restaurant.price || "$$$"}</p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-1">Features</h3>
                      <p>{typeof restaurant.features === 'string' 
                          ? restaurant.features 
                          : restaurant.features 
                            ? JSON.stringify(restaurant.features) 
                            : "Outdoor seating, Private dining"}
                      </p>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-1">Address</h3>
                      <p>
                        {formatAddress(restaurant.locations?.[0])}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div>
                <MultistepBookingForm
                  locationId={locationId}
                  restaurantId={restaurantId}
                  restaurantName={restaurantName}
                  restaurant={restaurant}
                />
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="special">
            <SpecialEventBooking 
              restaurantId={restaurant.id} 
              restaurant={restaurant} 
            />
          </TabsContent>
          
          <TabsContent value="recurring">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12 space-y-3">
                  <CalendarClock className="h-12 w-12 mx-auto text-muted-foreground" />
                  <h3 className="text-lg font-medium">Recurring Reservations</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    For recurring reservations, please contact our restaurant directly or 
                    book a special event and mention your recurring needs.
                  </p>
                  <div className="pt-4 flex justify-center gap-3">
                    <Button 
                      variant="outline"
                      onClick={() => window.location.href = `tel:${restaurant.locations?.[0]?.phone || '555-123-4567'}`}
                    >
                      Call Restaurant
                    </Button>
                    <Button onClick={() => setActiveTab("special")}>
                      Book Special Event
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
