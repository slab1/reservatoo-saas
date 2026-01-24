import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Container } from "@/components/ui/container";
import { useAuth } from "@/hooks/use-auth";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant";
import { RestaurantCustomizer } from "@/components/restaurant-owner/RestaurantCustomizer";
import { ReservationsTab } from "@/components/restaurant-owner/ReservationsTab";
import { MenuTab } from "@/components/restaurant-owner/MenuTab";
import { PaymentsTab } from "@/components/restaurant-owner/PaymentsTab";
import { SpecialEventsTab } from "@/components/restaurant-owner/SpecialEventsTab";
import { OverviewTab } from "@/components/restaurant-owner/OverviewTab";
import { WaitlistManagement } from "@/components/restaurant-owner/WaitlistManagement";
import { EnhancedAnalytics } from "@/components/restaurant-owner/EnhancedAnalytics";
import { 
  CalendarDays, 
  Utensils, 
  Settings, 
  Users, 
  Clock, 
  MapPin, 
  Star, 
  Palette,
  Package 
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RestaurantRegistrationPrompt } from "@/components/restaurant-owner/RestaurantRegistrationPrompt";
import { Skeleton } from "@/components/ui/skeleton";
import { reservationApi } from "@/api/reservation";
import { menuItemApi } from "@/api/menuItem";
import { restaurantPaymentApi } from "@/api/restaurant/payment";
import { reviewsApi } from "@/api/reviews";
import { SubscriptionStatusCard } from '@/components/partnership/SubscriptionStatusCard';
import { usePartnerSubscription } from '@/hooks/use-partner-subscription';
import { useNavigate } from 'react-router-dom';
import { Reservation } from "@/api/types";

// Import the new smaller components
import { OverviewCards } from "@/components/restaurant-owner/OverviewCards";
import { QuickActions } from "@/components/restaurant-owner/QuickActions";
import { RestaurantSelector } from "@/components/restaurant-owner/RestaurantSelector";
import { NoRestaurantsState } from "@/components/restaurant-owner/NoRestaurantsState";
import { NoSubscriptionState } from "@/components/restaurant-owner/NoSubscriptionState";
import { InventoryDashboard } from "@/components/inventory/InventoryDashboard";
import StaffManagement from "@/components/staff/StaffManagement";

export default function RestaurantOwnerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [overviewStats, setOverviewStats] = useState({
    reservations: 0,
    pendingReservations: 0,
    menuItems: 0,
    revenue: 0,
    rating: null as number | null,
    totalLocations: 0
  });

  const { subscription, loading: subscriptionLoading, refreshSubscription } = usePartnerSubscription();

  useEffect(() => {
    const fetchRestaurants = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        // Fetch only restaurants owned by the current user
        const { data: userRestaurants, error } = await supabase
          .from('restaurants')
          .select('*, locations:restaurant_locations(*)')
          .eq('admin_id', user.id);
        
        if (error) throw error;
        
        // Transform data to match Restaurant type
        const transformedRestaurants = (userRestaurants || []).map((r: any) => ({
          ...r,
          locations: r.locations?.map((loc: any) => ({
            ...loc,
            address: loc.address as string | { street?: string; city?: string; state?: string; zip?: string; country?: string }
          }))
        })) as Restaurant[];
        
        setRestaurants(transformedRestaurants);
        if (transformedRestaurants.length > 0) {
          setSelectedRestaurant(transformedRestaurants[0]);
        }
      } catch (error) {
        console.error("Error fetching restaurants:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, [user]);

  useEffect(() => {
    async function fetchOverviewStats() {
      if (!selectedRestaurant) return;
      try {
        const reservationsData = await reservationApi.getByRestaurantId(selectedRestaurant.id);
        const menuItems = await menuItemApi.getByRestaurantId(selectedRestaurant.id);
        const revenueMetrics = await restaurantPaymentApi.getRevenueAnalytics(selectedRestaurant.id, "all");
        const reviews = await reviewsApi.getByRestaurantId(selectedRestaurant.id);
        
        setReservations(reservationsData);
        setOverviewStats({
          reservations: reservationsData.length,
          pendingReservations: reservationsData.filter(r => r.status === 'pending').length,
          menuItems: menuItems.length,
          revenue: revenueMetrics?.totalRevenue || 0,
          rating: reviews.length > 0 ? (reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length) : null,
          totalLocations: (selectedRestaurant as any).locations?.length || 0
        });
      } catch (err) {
        setOverviewStats({ reservations: 0, pendingReservations: 0, menuItems: 0, revenue: 0, rating: null, totalLocations: 0 });
        setReservations([]);
      }
    }

    fetchOverviewStats();
  }, [selectedRestaurant]);

  const handleUpgradeSubscription = () => {
    navigate('/partnership');
  };

  const handleManageSubscription = () => {
    console.log('Manage subscription');
  };

  const handleAddMenuItems = () => setActiveTab("menu");
  const handleSetAvailability = () => setActiveTab("settings");
  const handleRestaurantSettings = () => setActiveTab("settings");

  if (!user) {
    return (
      <Container>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Authentication Required</CardTitle>
              <CardDescription>
                Please sign in to access the restaurant owner dashboard.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </Container>
    );
  }

  if (loading || subscriptionLoading) {
    return (
      <Container>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-4 w-48" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-32 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </Container>
    );
  }

  if (!subscription.hasActiveSubscription) {
    return (
      <Container>
        <NoSubscriptionState
          subscription={subscription}
          onUpgrade={handleUpgradeSubscription}
          onManage={handleManageSubscription}
        />
      </Container>
    );
  }

  if (restaurants.length === 0) {
    return (
      <Container>
        <NoRestaurantsState
          subscription={subscription}
          onUpgrade={handleUpgradeSubscription}
          onManage={handleManageSubscription}
          hasPending={false}
        />
      </Container>
    );
  }

  const hasPendingRestaurants = restaurants.some(r => r.status === 'pending');
  const hasRejectedRestaurants = restaurants.some(r => r.status === 'rejected');
  const activeRestaurants = restaurants.filter(r => r.status === 'approved' || !r.status);

  if (activeRestaurants.length === 0 && (hasPendingRestaurants || hasRejectedRestaurants)) {
    return (
      <Container>
        <NoRestaurantsState
          subscription={subscription}
          onUpgrade={handleUpgradeSubscription}
          onManage={handleManageSubscription}
          hasPending={hasPendingRestaurants}
          hasRejected={hasRejectedRestaurants}
        />
      </Container>
    );
  }

  return (
    <Container>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Restaurant Dashboard</h1>
            <p className="text-muted-foreground">
              Manage your restaurant operations and settings
            </p>
          </div>
          
          <RestaurantSelector
            restaurants={activeRestaurants}
            selectedRestaurant={selectedRestaurant}
            onSelect={setSelectedRestaurant}
          />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-5 md:grid-cols-10">
            <TabsTrigger value="overview">
              <Settings className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="reservations">
              <CalendarDays className="h-4 w-4 mr-2" />
              Reservations
            </TabsTrigger>
            <TabsTrigger value="waitlist">
              <Clock className="h-4 w-4 mr-2" />
              Waitlist
            </TabsTrigger>
            <TabsTrigger value="menu">
              <Utensils className="h-4 w-4 mr-2" />
              Menu
            </TabsTrigger>
            <TabsTrigger value="inventory">
              <Package className="h-4 w-4 mr-2" />
              Inventory
            </TabsTrigger>
            <TabsTrigger value="locations">
              <MapPin className="h-4 w-4 mr-2" />
              Locations
            </TabsTrigger>
            <TabsTrigger value="events">
              <Star className="h-4 w-4 mr-2" />
              Events
            </TabsTrigger>
            <TabsTrigger value="staff">
              <Users className="h-4 w-4 mr-2" />
              Staff
            </TabsTrigger>
            <TabsTrigger value="reviews">
              <Star className="h-4 w-4 mr-2" />
              Reviews
            </TabsTrigger>
            <TabsTrigger value="appearance">
              <Palette className="h-4 w-4 mr-2" />
              Appearance
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-2">
              <SubscriptionStatusCard 
                subscription={subscription}
                onUpgrade={handleUpgradeSubscription}
                onManage={handleManageSubscription}
              />
              <RestaurantRegistrationPrompt 
                restaurants={restaurants}
                subscription={subscription}
                onUpgrade={handleUpgradeSubscription}
                onManage={handleManageSubscription}
              />
            </div>
            
            <OverviewTab 
              restaurants={activeRestaurants}
              selectedRestaurantId={selectedRestaurant?.id}
              totalLocations={overviewStats.totalLocations}
              totalReservations={overviewStats.reservations}
              pendingReservations={overviewStats.pendingReservations}
              reservations={reservations as any}
              onRestaurantSelect={(restaurant) => {
                const fullRestaurant = activeRestaurants.find(r => r.id === restaurant.id);
                if (fullRestaurant) setSelectedRestaurant(fullRestaurant);
              }}
              onTabChange={setActiveTab}
            />

            <QuickActions
              onAddMenuItems={handleAddMenuItems}
              onSetAvailability={handleSetAvailability}
              onRestaurantSettings={handleRestaurantSettings}
            />
          </TabsContent>

          <TabsContent value="reservations">
            <ReservationsTab restaurantId={selectedRestaurant?.id} />
          </TabsContent>

          <TabsContent value="waitlist">
            {selectedRestaurant && <WaitlistManagement restaurantId={selectedRestaurant.id} />}
          </TabsContent>

          <TabsContent value="events">
            <SpecialEventsTab restaurantId={selectedRestaurant?.id} />
          </TabsContent>

          <TabsContent value="menu">
            <MenuTab restaurantId={selectedRestaurant?.id} />
          </TabsContent>

          <TabsContent value="inventory">
            <InventoryDashboard restaurantId={selectedRestaurant?.id} />
          </TabsContent>

          <TabsContent value="staff">
            <StaffManagement restaurantId={selectedRestaurant?.id} />
          </TabsContent>

          <TabsContent value="payments">
            <PaymentsTab restaurantId={selectedRestaurant?.id} />
          </TabsContent>

          <TabsContent value="analytics">
            <EnhancedAnalytics restaurantId={selectedRestaurant?.id} />
          </TabsContent>

          <TabsContent value="settings">
            <RestaurantCustomizer restaurantId={selectedRestaurant?.id} />
          </TabsContent>
        </Tabs>
      </div>
    </Container>
  );
}
