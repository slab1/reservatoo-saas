
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OverviewTab } from "@/components/restaurant-owner/OverviewTab";
import { MenuTab } from "@/components/restaurant-owner/MenuTab";
import { PaymentsTab } from "@/components/restaurant-owner/PaymentsTab";
import { RestaurantCustomizer } from "@/components/restaurant-owner/RestaurantCustomizer";
import { WaitlistManagement } from "@/components/restaurant-owner/WaitlistManagement";
import { useAuth } from "@/hooks/use-auth";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant";
import { toast } from "sonner";
import { Utensils, Menu, CreditCard, Settings, Clock } from "lucide-react";
import { roleApi } from "@/api/role";

export default function RestaurantOwner() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [userRestaurants, setUserRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRestaurants = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        const allRestaurants = await restaurantApi.getAll();
        let ownedRestaurants: Restaurant[] = [];
        
        // If superadmin or admin, show all restaurants
        if (user.role === 'superadmin' || user.role === 'admin') {
          ownedRestaurants = allRestaurants;
        }
        // If manager, only show restaurants where user is the admin
        else if (user.role === 'manager') {
          ownedRestaurants = allRestaurants.filter(restaurant => 
            restaurant.admin_id === user.id
          );
        }
        
        setUserRestaurants(ownedRestaurants);
        
        // Set the first restaurant as selected by default
        if (ownedRestaurants.length > 0 && !selectedRestaurantId) {
          setSelectedRestaurantId(ownedRestaurants[0].id);
        }
      } catch (error) {
        console.error("Error fetching restaurants:", error);
        toast.error("Failed to load your restaurants");
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, [user, selectedRestaurantId]);

  // Redirect if not authorized
  if (!user || (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'superadmin')) {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Restaurant Owner Dashboard</CardTitle>
            <CardDescription>
              Please log in with appropriate permissions to access your restaurant dashboard.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Create a restaurant object for components that expect a restaurant prop
  const selectedRestaurant = userRestaurants.find(r => r.id === selectedRestaurantId) || null;
  
  // Default values for overview tab
  const dummyProps = {
    totalLocations: userRestaurants.length,
    totalReservations: 0,
    pendingReservations: 0,
    onTabChange: (tab: string) => setActiveTab(tab)
  };

  return (
    <div className="container mx-auto py-10">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">Restaurant Dashboard</h1>
        <p className="text-muted-foreground">
          Manage your restaurant, menu, customers, and more.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Card className="animate-pulse">
            <CardHeader>
              <div className="h-7 w-1/3 bg-muted rounded"></div>
              <div className="h-4 w-1/2 bg-muted rounded"></div>
            </CardHeader>
            <CardContent>
              <div className="h-32 bg-muted rounded"></div>
            </CardContent>
          </Card>
        </div>
      ) : userRestaurants.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No Restaurants Found</CardTitle>
            <CardDescription>
              {user.role === 'superadmin' || user.role === 'admin' 
                ? "No restaurants have been created yet. You can create one from the admin dashboard."
                : "You don't have any restaurants yet. Create one to get started."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p>Use the restaurant creation form to add your first restaurant.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="space-y-8">
            <TabsList className="grid grid-cols-5 w-full max-w-2xl mx-auto">
              <TabsTrigger value="overview">
                <Utensils className="h-4 w-4 mr-2" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="menu">
                <Menu className="h-4 w-4 mr-2" />
                Menu
              </TabsTrigger>
              <TabsTrigger value="waitlist">
                <Clock className="h-4 w-4 mr-2" />
                Waitlist
              </TabsTrigger>
              <TabsTrigger value="payments">
                <CreditCard className="h-4 w-4 mr-2" />
                Payments
              </TabsTrigger>
              <TabsTrigger value="settings">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-8">
              <OverviewTab 
                restaurants={userRestaurants}
                totalLocations={userRestaurants.length}
                totalReservations={0}
                pendingReservations={0}
                onTabChange={(tab) => setActiveTab(tab)} 
              />
            </TabsContent>

            <TabsContent value="menu" className="space-y-8">
              <MenuTab restaurants={userRestaurants} />
            </TabsContent>
            
            <TabsContent value="waitlist" className="space-y-8">
              {selectedRestaurantId && (
                <WaitlistManagement restaurantId={selectedRestaurantId} />
              )}
            </TabsContent>

            <TabsContent value="payments" className="space-y-8">
              <PaymentsTab restaurantId={selectedRestaurantId} />
            </TabsContent>

            <TabsContent value="settings" className="space-y-8">
              <RestaurantCustomizer restaurantId={selectedRestaurantId} />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
