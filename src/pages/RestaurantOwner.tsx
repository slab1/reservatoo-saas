import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { useAuth } from "@/hooks/use-auth";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant";
import { RestaurantCustomizer } from "@/components/restaurant-owner/RestaurantCustomizer";
import { ReservationsTab } from "@/components/restaurant-owner/ReservationsTab";
import { MenuTab } from "@/components/restaurant-owner/MenuTab";
import { PaymentsTab } from "@/components/restaurant-owner/PaymentsTab";
import { Utensils, CalendarDays, Menu, CreditCard, Settings, Plus, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { reservationApi } from "@/api/reservation";
import { menuItemApi } from "@/api/menuItem";
import { paymentApi } from "@/api/payment";
import { reviewsApi } from "@/api/reviews";
import { SubscriptionStatusCard } from '@/components/partnership/SubscriptionStatusCard';
import { usePartnerSubscription } from '@/hooks/use-partner-subscription';
import { useNavigate } from 'react-router-dom';

export default function RestaurantOwnerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [overviewStats, setOverviewStats] = useState({
    reservations: 0,
    menuItems: 0,
    revenue: 0,
    rating: null as number | null,
  });

  const { subscription, loading: subscriptionLoading, refreshSubscription } = usePartnerSubscription();

  useEffect(() => {
    const fetchRestaurants = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        const allRestaurants = await restaurantApi.getAll();
        const userRestaurants = allRestaurants.filter(r => r.admin_id === user.id);
        
        setRestaurants(userRestaurants);
        if (userRestaurants.length > 0) {
          setSelectedRestaurant(userRestaurants[0]);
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
        // Fetch reservations count
        const reservations = await reservationApi.getByLocationId(selectedRestaurant.id);
        // Fetch menu items count
        const menuItems = await menuItemApi.getByRestaurantId(selectedRestaurant.id);
        // Fetch revenue (sum of payments)
        const revenueMetrics = await paymentApi.getRevenueMetrics(selectedRestaurant.id, "all");
        // Fetch average rating
        const reviews = await reviewsApi.getByRestaurantId(selectedRestaurant.id);
        setOverviewStats({
          reservations: reservations.length,
          menuItems: menuItems.length,
          revenue: revenueMetrics?.totalRevenue || 0,
          rating: reviews.length > 0 ? (reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length) : null,
        });
      } catch (err) {
        setOverviewStats({ reservations: 0, menuItems: 0, revenue: 0, rating: null });
      }
    }

    fetchOverviewStats();
  }, [selectedRestaurant]);

  const handleUpgradeSubscription = () => {
    navigate('/partnership');
  };

  const handleManageSubscription = () => {
    // TODO: Implement Stripe Customer Portal integration
    console.log('Manage subscription');
  };

  // Quick action handlers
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

  // Check subscription access
  if (!subscription.hasActiveSubscription) {
    return (
      <Container>
        <div className="flex items-center justify-center min-h-screen">
          <Card className="w-full max-w-lg">
            <CardHeader className="text-center">
              <AlertTriangle className="h-16 w-16 mx-auto text-yellow-500 mb-4" />
              <CardTitle>Subscription Required</CardTitle>
              <CardDescription>
                You need an active subscription to access the restaurant owner dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <SubscriptionStatusCard
                subscription={subscription}
                onUpgrade={handleUpgradeSubscription}
                onManage={handleManageSubscription}
              />
              <Button onClick={handleUpgradeSubscription} size="lg">
                <Plus className="mr-2 h-4 w-4" />
                Start Subscription
              </Button>
            </CardContent>
          </Card>
        </div>
      </Container>
    );
  }

  if (restaurants.length === 0) {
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
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <SubscriptionStatusCard
              subscription={subscription}
              onUpgrade={handleUpgradeSubscription}
              onManage={handleManageSubscription}
            />
            
            <Card>
              <CardHeader className="text-center">
                <Utensils className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <CardTitle>No Restaurants Found</CardTitle>
                <CardDescription>
                  Create your first restaurant to get started with the owner dashboard.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                <Button size="lg">
                  <Plus className="mr-2 h-4 w-4" />
                  Create Restaurant
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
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
          
          {restaurants.length > 1 && (
            <div className="flex gap-2">
              {restaurants.map((restaurant) => (
                <Button
                  key={restaurant.id}
                  variant={selectedRestaurant?.id === restaurant.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedRestaurant(restaurant)}
                >
                  {restaurant.name}
                </Button>
              ))}
            </div>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">
              <Settings className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="reservations">
              <CalendarDays className="h-4 w-4 mr-2" />
              Reservations
            </TabsTrigger>
            <TabsTrigger value="menu">
              <Menu className="h-4 w-4 mr-2" />
              Menu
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

          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <SubscriptionStatusCard
                subscription={subscription}
                onUpgrade={handleUpgradeSubscription}
                onManage={handleManageSubscription}
              />
              
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Reservations</CardTitle>
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{overviewStats.reservations}</div>
                  <p className="text-xs text-muted-foreground">{overviewStats.reservations === 0 ? "No reservations yet" : ""}</p>
                  <div className="mt-2 text-xs text-muted-foreground">Last 30 days: {/* TODO: show last 30 days count */}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Menu Items</CardTitle>
                  <Menu className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{overviewStats.menuItems}</div>
                  <p className="text-xs text-muted-foreground">{overviewStats.menuItems === 0 ? "No menu items yet" : ""}</p>
                  <div className="mt-2 text-xs text-muted-foreground">Most popular: {/* TODO: show most popular item */}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Revenue</CardTitle>
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">${overviewStats.revenue.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">{overviewStats.revenue === 0 ? "No revenue yet" : ""}</p>
                  <div className="mt-2 text-xs text-muted-foreground">Last 30 days: {/* TODO: show last 30 days revenue */}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Rating</CardTitle>
                  <Utensils className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{overviewStats.rating !== null ? overviewStats.rating.toFixed(1) : '-'}</div>
                  <p className="text-xs text-muted-foreground">{overviewStats.rating === null ? "No reviews yet" : ""}</p>
                  <div className="mt-2 text-xs text-muted-foreground">Recent review: {/* TODO: show recent review */}</div>
                </CardContent>
              </Card>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Common tasks to get your restaurant up and running</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={handleAddMenuItems}>
                  <Menu className="h-6 w-6" />
                  <span>Add Menu Items</span>
                </Button>
                <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={handleSetAvailability}>
                  <CalendarDays className="h-6 w-6" />
                  <span>Set Availability</span>
                </Button>
                <Button variant="outline" className="h-20 flex flex-col gap-2" onClick={handleRestaurantSettings}>
                  <Settings className="h-6 w-6" />
                  <span>Restaurant Settings</span>
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reservations">
            <ReservationsTab />
          </TabsContent>

          <TabsContent value="menu">
            <MenuTab restaurants={restaurants} />
          </TabsContent>

          <TabsContent value="payments">
            <PaymentsTab restaurantId={selectedRestaurant?.id} />
          </TabsContent>

          <TabsContent value="settings">
            <RestaurantCustomizer restaurantId={selectedRestaurant?.id} />
          </TabsContent>
        </Tabs>
      </div>
    </Container>
  );
}
