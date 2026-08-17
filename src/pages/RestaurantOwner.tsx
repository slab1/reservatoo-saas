import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Container } from "@/components/ui/container";
import { useAuth } from "@/hooks/use-auth";
import { Restaurant } from "@/api/types";
import { RestaurantCustomizer } from "@/components/restaurant-owner/RestaurantCustomizer";
import { ReservationsTab } from "@/components/restaurant-owner/ReservationsTab";
import { MenuTab } from "@/components/restaurant-owner/MenuTab";
import { PaymentsTab } from "@/components/restaurant-owner/PaymentsTab";
import { SpecialEventsTab } from "@/components/restaurant-owner/SpecialEventsTab";
import { InboxTab } from "@/components/restaurant-owner/InboxTab";
import { ReviewManagementTab } from "@/components/reviews/ReviewManagementTab";
import { OverviewTab } from "@/components/restaurant-owner/OverviewTab";
import { WaitlistManagement } from "@/components/restaurant-owner/WaitlistManagement";
import { EnhancedAnalytics } from "@/components/restaurant-owner/EnhancedAnalytics";
import { SubscriptionStatusCard } from "@/components/partnership/SubscriptionStatusCard";
import { RestaurantRegistrationPrompt } from "@/components/restaurant-owner/RestaurantRegistrationPrompt";
import {
  CalendarDays, 
  Utensils, 
  Settings, 
  Users, 
  Clock, 
  MapPin, 
  Star, 
  Palette,
  Package,
  CreditCard,
  BarChart3,
  Mail,
  type LucideIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePartnerSubscription } from '@/hooks/use-partner-subscription';
import { useNavigate } from 'react-router-dom';
import { useOwnerRestaurants } from "@/hooks/use-owner-restaurants";
import { useRestaurantOverview } from "@/hooks/use-restaurant-overview";
import { useFeatureGate } from "@/hooks/use-feature-gate";

// Import the new smaller components
import { OverviewCards } from "@/components/restaurant-owner/OverviewCards";
import { QuickActions } from "@/components/restaurant-owner/QuickActions";
import { RestaurantSelector } from "@/components/restaurant-owner/RestaurantSelector";
import { NoRestaurantsState } from "@/components/restaurant-owner/NoRestaurantsState";
import { NoSubscriptionState } from "@/components/restaurant-owner/NoSubscriptionState";
import { InventoryDashboard } from "@/components/inventory/InventoryDashboard";
import StaffManagement from "@/components/staff/StaffManagement";

// Tab definitions. Tabs with a `feature` key are gated by the restaurant's
// plan / override (see get_restaurant_features). Gated tabs render only when
// the feature is enabled; an active gated tab that becomes disabled redirects
// to overview.
const TAB_DEFS: Array<{
  value: string;
  label: string;
  icon: LucideIcon;
  feature?: string;
}> = [
  { value: "overview", label: "Overview", icon: CalendarDays },
  { value: "reservations", label: "Reservations", icon: Clock },
  { value: "waitlist", label: "Waitlist", icon: Users, feature: "waitlist" },
  { value: "menu", label: "Menu", icon: Utensils },
  { value: "staff", label: "Staff", icon: Users, feature: "staff_management" },
  { value: "inventory", label: "Inventory", icon: Package, feature: "inventory" },
  { value: "payments", label: "Payments", icon: CreditCard, feature: "payments" },
  { value: "events", label: "Special Events", icon: Star, feature: "special_events" },
  { value: "inbox", label: "Inbox", icon: Mail, feature: "contact_inbox" },
  { value: "reviews", label: "Reviews", icon: Star, feature: "review_replies" },
  { value: "analytics", label: "Analytics", icon: BarChart3, feature: "advanced_analytics" },
  { value: "settings", label: "Settings", icon: Settings },
];

export default function RestaurantOwnerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);

  // Remember where the owner left off: the active tab and the selected
  // restaurant survive refresh / return visits (localStorage).
  const OWNER_TABS = TAB_DEFS.map((t) => t.value);
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window === "undefined") return "overview";
    const saved = window.localStorage.getItem("reservatoo:owner:tab");
    return saved && OWNER_TABS.includes(saved) ? saved : "overview";
  });

  useEffect(() => {
    window.localStorage.setItem("reservatoo:owner:tab", activeTab);
  }, [activeTab]);

  const { subscription: partnerSubscription, loading: subscriptionLoading } = usePartnerSubscription();
  const { data: restaurants = [], isLoading: loadingRestaurants } = useOwnerRestaurants(user?.id);
  const { data: overviewData, isLoading: loadingOverview } = useRestaurantOverview(selectedRestaurant);

  // Feature gating: plan + superadmin overrides decide which tabs exist.
  const { isEnabled, loading: featuresLoading } = useFeatureGate(selectedRestaurant?.id);

  // A gated tab shows when: no restaurant selected yet (nothing to gate), or
  // features have finished loading and the feature is enabled. While loading
  // we hide gated tabs rather than flash them on/off.
  const canShowTab = (def: (typeof TAB_DEFS)[number]) =>
    !def.feature || !selectedRestaurant?.id || (!featuresLoading && isEnabled(def.feature));

  const activeTabDef = TAB_DEFS.find((t) => t.value === activeTab);
  const activeTabGatedOff =
    Boolean(activeTabDef?.feature) &&
    Boolean(selectedRestaurant?.id) &&
    !featuresLoading &&
    !isEnabled(activeTabDef.feature as string);

  // Redirect away from a tab the plan/override has just disabled.
  useEffect(() => {
    if (activeTabGatedOff) setActiveTab("overview");
  }, [activeTabGatedOff, activeTab]);

  // Restore the previously selected restaurant once the list loads; fall back
  // to the first restaurant. Never overwrite an in-session user pick.
  useEffect(() => {
    if (!restaurants.length) return;
    if (selectedRestaurant && restaurants.some((r) => r.id === selectedRestaurant.id)) return;
    const savedId = window.localStorage.getItem("reservatoo:owner:restaurantId");
    const saved = restaurants.find((r) => r.id === savedId);
    setSelectedRestaurant(saved ?? restaurants[0]);
  }, [restaurants, selectedRestaurant]);

  useEffect(() => {
    if (selectedRestaurant) {
      window.localStorage.setItem("reservatoo:owner:restaurantId", selectedRestaurant.id);
    }
  }, [selectedRestaurant]);

  const handleAddMenuItems = () => setActiveTab("menu");
  const handleSetAvailability = () => setActiveTab("reservations");
  const handleRestaurantSettings = () => setActiveTab("settings");

  const reservations = overviewData?.reservations || [];
  const overviewStats = overviewData?.stats || {
    reservations: 0,
    pendingReservations: 0,
    menuItems: 0,
    revenue: 0,
    rating: null,
    totalLocations: 0
  };

  const handleUpgradeSubscription = () => {
    navigate('/partnership');
  };

  const handleManageSubscription = () => {
    console.log('Manage subscription');
  };

  const loading = loadingRestaurants || subscriptionLoading || loadingOverview;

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

  if (loadingRestaurants) {
    return (
      <Container className="py-8">
        <div className="space-y-8">
          <Skeleton className="h-10 w-64" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <Skeleton className="h-[400px]" />
        </div>
      </Container>
    );
  }

  if (restaurants.length === 0) {
    return (
      <Container className="py-8">
        <NoRestaurantsState 
          subscription={partnerSubscription}
          onUpgrade={handleUpgradeSubscription}
          onManage={handleManageSubscription}
        />
      </Container>
    );
  }

  return (
    <Container className="py-8">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Restaurant Dashboard</h1>
            <p className="text-muted-foreground">Manage your restaurants and reservations</p>
          </div>
          
          <div className="flex items-center gap-4">
            <RestaurantSelector 
              restaurants={restaurants}
              selectedRestaurant={selectedRestaurant}
              onSelect={setSelectedRestaurant}
            />
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-12 h-auto">
            {TAB_DEFS.filter(canShowTab).map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-2 py-2">
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          <div className="mt-8">
            <TabsContent value="overview" className="space-y-8">
              <OverviewCards stats={overviewStats} />
              <QuickActions 
                onAddMenuItems={handleAddMenuItems}
                onSetAvailability={handleSetAvailability}
                onRestaurantSettings={handleRestaurantSettings}
              />
              <OverviewTab 
                restaurants={restaurants}
                selectedRestaurantId={selectedRestaurant?.id}
                totalLocations={overviewStats.totalLocations}
                totalReservations={overviewStats.reservations}
                pendingReservations={overviewStats.pendingReservations}
                reservations={reservations}
                onTabChange={setActiveTab}
                onRestaurantSelect={setSelectedRestaurant}
              />
            </TabsContent>

            <TabsContent value="reservations">
              <ReservationsTab restaurantId={selectedRestaurant?.id} />
            </TabsContent>

            <TabsContent value="waitlist">
              <WaitlistManagement restaurantId={selectedRestaurant?.id || ''} />
            </TabsContent>

            <TabsContent value="menu">
              <MenuTab restaurantId={selectedRestaurant?.id} />
            </TabsContent>

            <TabsContent value="staff">
              <StaffManagement restaurantId={selectedRestaurant?.id} />
            </TabsContent>

            <TabsContent value="inventory">
              <InventoryDashboard restaurantId={selectedRestaurant?.id} />
            </TabsContent>

            <TabsContent value="payments">
              <PaymentsTab restaurantId={selectedRestaurant?.id} />
            </TabsContent>

            <TabsContent value="events">
              <SpecialEventsTab restaurantId={selectedRestaurant?.id} />
            </TabsContent>

            <TabsContent value="reviews">
              <ReviewManagementTab
                restaurantId={selectedRestaurant?.id}
                restaurantName={selectedRestaurant?.name}
              />
            </TabsContent>

            <TabsContent value="inbox">
              <InboxTab restaurantId={selectedRestaurant?.id} />
            </TabsContent>

            <TabsContent value="analytics">
              <EnhancedAnalytics restaurantId={selectedRestaurant?.id} />
            </TabsContent>

            <TabsContent value="settings">
              <div className="space-y-6">
                <SubscriptionStatusCard 
                  subscription={partnerSubscription} 
                  onUpgrade={handleUpgradeSubscription}
                  onManage={handleManageSubscription}
                />
                {selectedRestaurant && (
                  <RestaurantCustomizer restaurant={selectedRestaurant} />
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </Container>
  );
}
