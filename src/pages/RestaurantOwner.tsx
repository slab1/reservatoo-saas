
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Container } from "@/components/ui/container";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { RestaurantCustomizer } from "@/components/restaurant-owner/RestaurantCustomizer";
import { MenuTab } from "@/components/restaurant-owner/MenuTab";
import { ReservationsTab } from "@/components/restaurant-owner/ReservationsTab";
import { AnalyticsTab } from "@/components/restaurant-owner/AnalyticsTab";
import { StaffTab } from "@/components/restaurant-owner/StaffTab";
import { PaymentsTab } from "@/components/restaurant-owner/PaymentsTab";
import { useAuth } from "@/hooks/use-auth";
import restaurantApi from "@/api/restaurant";
import { Restaurant } from "@/api/types";
import { PageHeader } from "@/components/layout/page-header";
import { UtensilsCrossed, Search, Plus } from "lucide-react";

export function RestaurantOwnerPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("restaurants");
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);

  // Fetch user's restaurants
  const {
    data: restaurants = [],
    isLoading,
    refetch: refetchRestaurants,
    error,
  } = useQuery({
    queryKey: ["owner-restaurants", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await restaurantApi.getAll();
    },
    enabled: !!user,
  });

  // Automatically select first restaurant if none selected
  useEffect(() => {
    if (restaurants.length > 0 && !selectedRestaurantId) {
      const userOwnedRestaurants = restaurants.filter(r => r.admin_id === user?.id);
      if (userOwnedRestaurants.length > 0) {
        setSelectedRestaurantId(userOwnedRestaurants[0].id);
      }
    }
  }, [restaurants, selectedRestaurantId, user?.id]);

  // Check if user is authenticated
  useEffect(() => {
    if (!user) {
      toast.error("Please sign in to access the restaurant owner dashboard");
      navigate("/login");
    }
  }, [user, navigate]);

  // Filter restaurants by search term
  const filteredRestaurants = restaurants.filter((restaurant: Restaurant) => {
    // Only show restaurants where user is admin
    if (restaurant.admin_id !== user?.id) return false;
    
    // Filter by search term
    return restaurant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      restaurant.cuisine?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      restaurant.description?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleCreateRestaurant = () => {
    navigate("/restaurants/new");
  };

  if (!user) {
    return <div>Please sign in to access this page.</div>;
  }

  if (error) {
    return <div>Error loading restaurants: {(error as Error).message}</div>;
  }

  return (
    <div className="pb-10">
      <PageHeader
        title="Restaurant Management"
        description="Manage your restaurants, menus, and reservations"
      />
      
      <Container>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="flex justify-between items-center">
            <TabsList className="hidden sm:flex">
              <TabsTrigger value="restaurants">My Restaurants</TabsTrigger>
              <TabsTrigger value="menu">Menu</TabsTrigger>
              <TabsTrigger value="reservations">Reservations</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <TabsTrigger value="staff">Staff</TabsTrigger>
              <TabsTrigger value="payments">Payments</TabsTrigger>
            </TabsList>
            
            {/* Mobile tabs */}
            <div className="sm:hidden w-full">
              <select 
                className="w-full border border-input bg-background px-3 py-2 rounded-md"
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value)}
              >
                <option value="restaurants">My Restaurants</option>
                <option value="menu">Menu</option>
                <option value="reservations">Reservations</option>
                <option value="analytics">Analytics</option>
                <option value="staff">Staff</option>
                <option value="payments">Payments</option>
              </select>
            </div>
          </div>
          
          <TabsContent value="restaurants" className="space-y-6">
            <div className="flex justify-between items-center">
              <div className="relative max-w-sm">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search restaurants..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button onClick={handleCreateRestaurant}>
                <Plus className="mr-2 h-4 w-4" /> 
                Add Restaurant
              </Button>
            </div>
            
            {isLoading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="overflow-hidden">
                    <Skeleton className="w-full h-48" />
                    <CardHeader>
                      <Skeleton className="h-6 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-20 w-full" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredRestaurants.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <UtensilsCrossed className="mx-auto h-12 w-12 text-muted-foreground opacity-50 mb-4" />
                  <h3 className="text-xl font-medium mb-2">No restaurants yet</h3>
                  <p className="text-muted-foreground mb-6">
                    Start by creating your first restaurant
                  </p>
                  <Button onClick={handleCreateRestaurant}>
                    <Plus className="mr-2 h-4 w-4" /> 
                    Create Restaurant
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredRestaurants.map((restaurant) => (
                  <Card key={restaurant.id} className="overflow-hidden">
                    <div className="aspect-video relative">
                      {restaurant.image_url ? (
                        <img 
                          src={restaurant.image_url} 
                          alt={restaurant.name}
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <div className="h-full w-full bg-muted flex items-center justify-center">
                          <UtensilsCrossed className="h-12 w-12 text-muted-foreground/50" />
                        </div>
                      )}
                    </div>
                    <CardHeader>
                      <CardTitle>{restaurant.name}</CardTitle>
                      <CardDescription>{restaurant.cuisine}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="line-clamp-3 text-sm">
                        {restaurant.description || "No description provided."}
                      </p>
                    </CardContent>
                    <CardFooter className="flex justify-between">
                      <Button 
                        variant="outline" 
                        onClick={() => navigate(`/restaurants/${restaurant.id}/edit`)}
                      >
                        Edit Details
                      </Button>
                      <Button
                        onClick={() => {
                          setSelectedRestaurantId(restaurant.id);
                          setActiveTab("menu");
                        }}
                      >
                        Manage Restaurant
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
            
            {filteredRestaurants.length > 0 && (
              <div className="mt-6">
                <RestaurantCustomizer restaurantId={selectedRestaurantId || undefined} />
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="menu">
            <MenuTab restaurants={filteredRestaurants as Restaurant[]} />
          </TabsContent>
          
          <TabsContent value="reservations">
            <ReservationsTab restaurants={filteredRestaurants as Restaurant[]} />
          </TabsContent>
          
          <TabsContent value="analytics">
            <AnalyticsTab restaurants={filteredRestaurants as Restaurant[]} />
          </TabsContent>
          
          <TabsContent value="staff">
            <StaffTab restaurants={filteredRestaurants as Restaurant[]} />
          </TabsContent>
          
          <TabsContent value="payments">
            <PaymentsTab restaurants={filteredRestaurants as Restaurant[]} />
          </TabsContent>
        </Tabs>
      </Container>
    </div>
  );
}

export default RestaurantOwnerPage;
