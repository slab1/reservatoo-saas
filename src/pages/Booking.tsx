import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import MultistepBookingForm from "@/components/booking/MultistepBookingForm";
import { SpecialEventBooking } from "@/components/booking/SpecialEventBooking";
import { CalendarDays, Users, CalendarClock } from "lucide-react";

export default function Booking() {
  const { id } = useParams<{ id: string }>();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>("regular");

  useEffect(() => {
    const fetchRestaurant = async () => {
      try {
        if (id) {
          setLoading(true);
          const data = await restaurantApi.getById(id);
          setRestaurant(data);
        }
      } catch (error) {
        console.error("Error fetching restaurant:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurant();
  }, [id]);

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
        <Card className="max-w-6xl mx-auto">
          <CardContent className="py-10 text-center">
            <h2 className="text-2xl font-bold mb-2">Restaurant Not Found</h2>
            <p className="text-muted-foreground mb-4">
              We couldn't find the restaurant you're looking for.
            </p>
            <Button asChild>
              <a href="/restaurants">Browse Restaurants</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Use the first location if available, or create a mock location ID
  const locationId = restaurant.locations?.[0]?.id || restaurant.id;
  const restaurantId = restaurant.id;
  const restaurantName = restaurant.name;

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">{restaurant.name}</h1>
          <p className="text-muted-foreground">
            {restaurant.cuisine} • {restaurant.price} •{" "}
            {restaurant.locations && restaurant.locations[0]
              ? (() => {
                  const loc = restaurant.locations[0];
                  // Handle JSONB address structure
                  const address = loc.address as any;
                  const city = typeof address === 'object' ? address?.city : loc.city;
                  const state = typeof address === 'object' ? address?.state : loc.state;
                  return city ? `${city}${state ? `, ${state}` : ''}` : "Location Available";
                })()
              : "Multiple Locations"}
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
                        {restaurant.locations && restaurant.locations[0]
                          ? (() => {
                              const loc = restaurant.locations[0];
                              const address = loc.address as any;
                              if (typeof address === 'object') {
                                return `${address?.street || ''}, ${address?.city || ''}`;
                              }
                              return `${address || ''}, ${loc.city || ''}`;
                            })()
                          : "Contact for location details"}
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
                />
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="special">
            <SpecialEventBooking restaurantId={restaurant.id} />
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
