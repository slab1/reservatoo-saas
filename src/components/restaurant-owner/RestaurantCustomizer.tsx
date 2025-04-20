import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RestaurantProfileEditor } from "./RestaurantProfileEditor";
import { Restaurant } from "@/api/types";
import { useAuth } from "@/hooks/use-auth";
import restaurantApi from "@/api/restaurant";
import { Skeleton } from "@/components/ui/skeleton";
import { Utensils, LayoutGrid, Clock, Settings } from "lucide-react";

export function RestaurantCustomizer({ restaurantId }: { restaurantId?: string }) {
  const { user } = useAuth();
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("profile");

  useEffect(() => {
    const fetchRestaurantData = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        
        // If a specific restaurant ID is provided, fetch that restaurant
        if (restaurantId) {
          const data = await restaurantApi.getById(restaurantId);
          setRestaurant(data);
        } else {
          // Otherwise fetch all restaurants owned by this user and use the first one
          const restaurants = await restaurantApi.getAll();
          const userRestaurants = restaurants.filter(r => r.admin_id === user.id);
          
          if (userRestaurants.length > 0) {
            const data = await restaurantApi.getById(userRestaurants[0].id);
            setRestaurant(data);
          }
        }
      } catch (error) {
        console.error("Error fetching restaurant data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurantData();
  }, [user, restaurantId]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-72 mb-2" />
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!restaurant) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Restaurant Customization</CardTitle>
          <CardDescription>
            You don't have any restaurants yet. Create your first restaurant to customize it.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-12">
          <Utensils className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
          <p className="text-muted-foreground">No restaurants found</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Restaurant Customization</CardTitle>
          <CardDescription>
            Personalize your restaurant profile, waitlist settings, and more
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="px-6">
              <TabsList className="w-full grid grid-cols-3">
                <TabsTrigger value="profile" className="flex items-center gap-1.5">
                  <Utensils className="h-4 w-4" />
                  Restaurant Profile
                </TabsTrigger>
                <TabsTrigger value="waitlist" className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  Waitlist Settings
                </TabsTrigger>
                <TabsTrigger value="appearance" className="flex items-center gap-1.5">
                  <LayoutGrid className="h-4 w-4" />
                  Appearance
                </TabsTrigger>
              </TabsList>
            </div>
            
            <div className="p-6">
              <TabsContent value="profile" className="mt-0">
                <RestaurantProfileEditor 
                  restaurant={restaurant} 
                  onUpdate={() => {
                    // Refresh restaurant data when updated
                    if (restaurant?.id) {
                      restaurantApi.getById(restaurant.id).then(data => {
                        setRestaurant(data);
                      });
                    }
                  }}
                />
              </TabsContent>
              
              <TabsContent value="waitlist" className="mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle>Waitlist Settings</CardTitle>
                    <CardDescription>Configure how your waitlist operates</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="bg-muted/30 p-4 rounded-lg text-sm text-muted-foreground">
                      <p>Customize your waitlist behavior, notifications, and guest experience.</p>
                    </div>
                    
                    {/* Add waitlist settings form here */}
                    <p>Waitlist settings coming soon...</p>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="appearance" className="mt-0">
                <Card>
                  <CardHeader>
                    <CardTitle>Appearance Settings</CardTitle>
                    <CardDescription>Customize the look and feel of your restaurant pages</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="bg-muted/30 p-4 rounded-lg text-sm text-muted-foreground">
                      <p>Choose colors, fonts, and layout preferences for your restaurant's digital presence.</p>
                    </div>
                    
                    {/* Add appearance settings form here */}
                    <p>Appearance settings coming soon...</p>
                  </CardContent>
                </Card>
              </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
