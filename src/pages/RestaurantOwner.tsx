
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Utensils, CalendarDays, MapPin, DollarSign, Menu, Users } from "lucide-react";
import { RestaurantsTable } from "@/components/admin/RestaurantsTable";
import { ReservationsTable } from "@/components/admin/ReservationsTable";
import { LocationsTable } from "@/components/admin/LocationsTable";
import { supabase } from "@/integrations/supabase/client";

export default function RestaurantOwner() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [restaurants, setRestaurants] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [totalReservations, setTotalReservations] = useState(0);
  const [pendingReservations, setPendingReservations] = useState(0);
  const [totalLocations, setTotalLocations] = useState(0);

  useEffect(() => {
    // Redirect if not a restaurant owner
    if (!isLoading && user) {
      if (user.role !== 'manager') {
        toast.error("You don't have permission to access this page");
        navigate("/");
      } else {
        loadDashboardData();
      }
    } else if (!isLoading && !user) {
      toast.error("Please login to access this page");
      navigate("/login");
    }
  }, [user, isLoading, navigate]);

  const loadDashboardData = async () => {
    try {
      if (!user) return;
      
      // Temporary mock implementation since getByManager doesn't exist
      // In a real implementation, you would fetch the manager's restaurants
      const { data: restaurantData, error } = await supabase
        .from("restaurants")
        .select("*, locations:restaurant_locations(*)")
        .eq("adminId", user.id);
      
      if (error) {
        throw error;
      }
      
      setRestaurants(restaurantData || []);
      
      // Calculate locations
      let locationCount = 0;
      let allReservations = [];
      let pendingCount = 0;
      
      for (const restaurant of restaurantData || []) {
        const locations = restaurant.locations || [];
        locationCount += locations.length;
        
        for (const location of locations) {
          try {
            const { data: locationReservations } = await supabase
              .from("reservations")
              .select("*")
              .eq("restaurant_location_id", location.id);
              
            if (locationReservations) {
              allReservations = [...allReservations, ...locationReservations];
              pendingCount += locationReservations.filter(r => r.status === 'pending').length;
            }
          } catch (locError) {
            console.error("Error fetching location reservations:", locError);
          }
        }
      }
      
      setTotalLocations(locationCount);
      setReservations(allReservations);
      setTotalReservations(allReservations.length);
      setPendingReservations(pendingCount);
      
    } catch (error) {
      console.error("Error loading dashboard data:", error);
      toast.error("Failed to load dashboard data");
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!user || user.role !== 'manager') {
    return null;
  }

  return (
    <div className="container mx-auto py-10">
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Restaurant Management Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your restaurants, reservations, and locations.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid grid-cols-5 md:w-[750px]">
            <TabsTrigger value="overview">
              <Utensils className="mr-2 h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="reservations">
              <CalendarDays className="mr-2 h-4 w-4" />
              Reservations
            </TabsTrigger>
            <TabsTrigger value="locations">
              <MapPin className="mr-2 h-4 w-4" />
              Locations
            </TabsTrigger>
            <TabsTrigger value="menu">
              <Menu className="mr-2 h-4 w-4" />
              Menu
            </TabsTrigger>
            <TabsTrigger value="payments">
              <DollarSign className="mr-2 h-4 w-4" />
              Payments
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Your Restaurants</CardTitle>
                  <Utensils className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{restaurants.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Restaurant Locations</CardTitle>
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalLocations}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Reservations</CardTitle>
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{totalReservations}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending Reservations</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{pendingReservations}</div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Commonly used management tasks</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-4">
                <Button onClick={() => setActiveTab("reservations")}>Manage Reservations</Button>
                <Button onClick={() => setActiveTab("locations")}>Manage Locations</Button>
                <Button onClick={() => setActiveTab("menu")}>Edit Menu</Button>
                <Button onClick={() => setActiveTab("payments")}>View Payments</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reservations">
            <ReservationsTable />
          </TabsContent>

          <TabsContent value="locations">
            <LocationsTable />
          </TabsContent>

          <TabsContent value="menu">
            <Card>
              <CardHeader>
                <CardTitle>Menu Management</CardTitle>
                <CardDescription>Manage your restaurant's menu items</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">Select a restaurant to manage its menu:</p>
                {restaurants.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {restaurants.map(restaurant => (
                      <Card key={restaurant.id} className="cursor-pointer hover:bg-gray-50">
                        <CardHeader>
                          <CardTitle>{restaurant.name}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Button>Manage Menu</Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <p>No restaurants found. Please add a restaurant first.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle>Payment History</CardTitle>
                <CardDescription>View and manage payments for your restaurants</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Payment history feature is coming soon.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
