import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Container } from "@/components/ui/container";
import { useAuth } from "@/hooks/use-auth";
import { Restaurant } from "@/api/types";
import { RestaurantCustomizer } from "@/components/restaurant-owner/RestaurantCustomizer";
import { ReservationsTab } from "@/components/restaurant-owner/ReservationsTab";
import { MenuTab } from "@/components/restaurant-owner/MenuTab";
import { PaymentsTab } from "@/components/restaurant-owner/PaymentsTab";
import { SpecialEventsTab } from "@/components/restaurant-owner/SpecialEventsTab";
import { OverviewTab } from "@/components/restaurant-owner/OverviewTab";
import { WaitlistManagement } from "@/components/restaurant-owner/WaitlistManagement";
import { EnhancedAnalytics } from "@/components/restaurant-owner/EnhancedAnalytics";
import { SubscriptionStatusCard } from "@/components/partnership/SubscriptionStatusCard";
import { 
  CalendarDays, 
  Utensils, 
  Settings, 
  ClipboardList,
  LayoutDashboard,
  UsersRound,
  Boxes,
  BarChart3
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePartnerSubscription } from '@/hooks/use-partner-subscription';
import { useNavigate } from 'react-router-dom';
import { useOwnerRestaurants } from "@/hooks/use-owner-restaurants";
import { useRestaurantOverview } from "@/hooks/use-restaurant-overview";
import { OverviewCards } from "@/components/restaurant-owner/OverviewCards";
import { QuickActions } from "@/components/restaurant-owner/QuickActions";
import { RestaurantSelector } from "@/components/restaurant-owner/RestaurantSelector";
import { NoRestaurantsState } from "@/components/restaurant-owner/NoRestaurantsState";
import { InventoryDashboard } from "@/components/inventory/InventoryDashboard";
import StaffManagement from "@/components/staff/StaffManagement";
import { GlobalErrorBoundary } from "@/components/ErrorBoundary/GlobalErrorBoundary";
import { Badge } from "@/components/ui/badge";

const ALLOWED_PRIMARY_TABS = ["overview", "service", "menu", "team", "operations", "insights", "settings"] as const;
type PrimaryTab = typeof ALLOWED_PRIMARY_TABS[number];
const ALLOWED_SERVICE_SUB = ["reservations", "waitlist"] as const;
const ALLOWED_OPS_SUB = ["inventory", "payments", "events"] as const;

function TabSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      {[...Array(lines)].map((_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}

function SectionErrorFallback({ title }: { title: string }) {
  return (
    <Card className="border-destructive/50 bg-destructive/5">
      <CardHeader>
        <CardTitle className="text-destructive text-base">Couldn’t load {title}</CardTitle>
        <CardDescription>Try refreshing the page. If it persists, contact support.</CardDescription>
      </CardHeader>
    </Card>
  );
}

export default function RestaurantOwnerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const serviceParam = searchParams.get("service");
  const opParam = searchParams.get("op");
  const initialTab: PrimaryTab = tabParam && (ALLOWED_PRIMARY_TABS as readonly string[]).includes(tabParam) ? (tabParam as PrimaryTab) : "overview";
  const initialService: string = serviceParam && (ALLOWED_SERVICE_SUB as readonly string[]).includes(serviceParam) ? serviceParam : "reservations";
  const initialOps: string = opParam && (ALLOWED_OPS_SUB as readonly string[]).includes(opParam) ? opParam : "inventory";
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [activeTab, setActiveTab] = useState<PrimaryTab>(initialTab);
  const [serviceSubTab, setServiceSubTab] = useState(initialService);
  const [operationsSubTab, setOperationsSubTab] = useState(initialOps);

  const { subscription: partnerSubscription, loading: subscriptionLoading } = usePartnerSubscription();
  const { data: restaurants = [], isLoading: loadingRestaurants, error: restaurantsError } = useOwnerRestaurants(user?.id);
  const { data: overviewData, isLoading: loadingOverview, error: overviewError } = useRestaurantOverview(selectedRestaurant);

  useEffect(() => {
    if (restaurants.length > 0 && !selectedRestaurant) {
      setSelectedRestaurant(restaurants[0]);
    }
    if (restaurants.length === 0) {
      setSelectedRestaurant(null);
    }
  }, [restaurants, selectedRestaurant]);

  // Keep selectedRestaurant in sync if list changes (e.g., after creation)
  useEffect(() => {
    if (selectedRestaurant && !restaurants.find(r => r.id === selectedRestaurant.id)) {
      setSelectedRestaurant(restaurants[0] ?? null);
    }
  }, [restaurants, selectedRestaurant]);

  // Deep-link sync: keep state ↔ URL ?tab= + sub-tabs (service, op)
  const syncParams = useCallback((nextTab: PrimaryTab, nextService: string, nextOp: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (nextTab === "overview") {
      newParams.delete("tab");
      newParams.delete("service");
      newParams.delete("op");
    } else {
      newParams.set("tab", nextTab);
      if (nextTab === "service") {
        newParams.set("service", (ALLOWED_SERVICE_SUB as readonly string[]).includes(nextService) ? nextService : "reservations");
        newParams.delete("op");
      } else if (nextTab === "operations") {
        newParams.set("op", (ALLOWED_OPS_SUB as readonly string[]).includes(nextOp) ? nextOp : "inventory");
        newParams.delete("service");
      } else {
        newParams.delete("service");
        newParams.delete("op");
      }
    }
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const t = searchParams.get("tab");
    const s = searchParams.get("service");
    const o = searchParams.get("op");
    if (t && (ALLOWED_PRIMARY_TABS as readonly string[]).includes(t) && t !== activeTab) {
      setActiveTab(t as PrimaryTab);
    }
    if (s && (ALLOWED_SERVICE_SUB as readonly string[]).includes(s) && s !== serviceSubTab) {
      setServiceSubTab(s);
    }
    if (o && (ALLOWED_OPS_SUB as readonly string[]).includes(o) && o !== operationsSubTab) {
      setOperationsSubTab(o);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handlePrimaryTabChange = useCallback((v: string) => {
    const next = (ALLOWED_PRIMARY_TABS as readonly string[]).includes(v) ? (v as PrimaryTab) : "overview";
    setActiveTab(next);
    syncParams(next, serviceSubTab, operationsSubTab);
  }, [serviceSubTab, operationsSubTab, syncParams]);

  const handleServiceChange = useCallback((v: string) => {
    const next = (ALLOWED_SERVICE_SUB as readonly string[]).includes(v) ? v : "reservations";
    setServiceSubTab(next);
    const newParams = new URLSearchParams(searchParams);
    newParams.set("tab", "service");
    newParams.set("service", next);
    newParams.delete("op");
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleOperationsChange = useCallback((v: string) => {
    const next = (ALLOWED_OPS_SUB as readonly string[]).includes(v) ? v : "inventory";
    setOperationsSubTab(next);
    const newParams = new URLSearchParams(searchParams);
    newParams.set("tab", "operations");
    newParams.delete("service");
    newParams.set("op", next);
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleAddMenuItems = () => handlePrimaryTabChange("menu");
  const handleSetAvailability = () => {
    handlePrimaryTabChange("service");
    handleServiceChange("reservations");
  };
  const handleRestaurantSettings = () => handlePrimaryTabChange("settings");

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
    navigate('/partnership');
  };

  const loading = loadingRestaurants || subscriptionLoading;

  if (!user) {
    return (
      <Container>
        <div className="flex items-center justify-center min-h-[60vh]">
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
        <div className="space-y-8" role="status" aria-label="Loading dashboard">
          <Skeleton className="h-10 w-64" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-[400px] rounded-lg" />
        </div>
      </Container>
    );
  }

  if (restaurantsError) {
    return (
      <Container className="py-8">
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader>
            <CardTitle className="text-destructive">Failed to load restaurants</CardTitle>
            <CardDescription>We couldn’t fetch your restaurants. Check your connection and try again.</CardDescription>
          </CardHeader>
        </Card>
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
    <Container className="py-6 md:py-8">
      <div className="flex flex-col gap-6 md:gap-8">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Restaurant Dashboard</h1>
              <p className="text-sm md:text-base text-muted-foreground">Manage your restaurants and reservations</p>
            </div>
            
            <div className="flex items-center gap-3 flex-wrap">
              <RestaurantSelector 
                restaurants={restaurants}
                selectedRestaurant={selectedRestaurant}
                onSelect={setSelectedRestaurant}
              />
              {selectedRestaurant && (
                <Badge variant="outline" className="hidden sm:inline-flex max-w-[160px] truncate" title={selectedRestaurant.name}>
                  {selectedRestaurant.name}
                </Badge>
              )}
              {selectedRestaurant?.status === 'pending' && (
                <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending review</Badge>
              )}
              {selectedRestaurant?.status === 'rejected' && (
                <Badge variant="destructive">Rejected</Badge>
              )}
            </div>
          </div>
          {selectedRestaurant?.status === 'pending' && (
            <p className="text-xs text-muted-foreground">
              Your application is under review — you&apos;ll be notified once approved. No action needed.
            </p>
          )}
          {selectedRestaurant?.status === 'rejected' && (
            <p className="text-xs text-muted-foreground">
              This application was not approved. Update your details and resubmit, or contact support for more info.
            </p>
          )}
          {overviewError && (
            <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
              <CardHeader className="py-3">
                <CardDescription className="text-amber-800 dark:text-amber-200 text-xs">
                  Some overview data failed to load — charts may be incomplete. Refresh to retry.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>

        <Tabs value={activeTab} onValueChange={handlePrimaryTabChange} className="w-full">
          {/* Mobile-friendly primary nav: horizontally scrollable, labels always visible */}
          <div className="w-full overflow-x-auto scrollbar-none -mx-1 px-1">
            <TabsList className="inline-flex h-auto w-auto min-w-full sm:w-full justify-start gap-1 p-1.5 bg-muted rounded-lg">
              <TabsTrigger value="overview" className="flex items-center gap-1.5 md:gap-2 py-2.5 px-3 text-xs md:text-sm whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px]" aria-label="Overview">
                <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Overview</span>
              </TabsTrigger>
              <TabsTrigger value="service" className="flex items-center gap-1.5 md:gap-2 py-2.5 px-3 text-xs md:text-sm whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px]" aria-label="Service, reservations and waitlist">
                <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Service</span>
                <span className="hidden lg:inline text-[10px] text-muted-foreground font-normal">(Reservations &amp; Waitlist)</span>
              </TabsTrigger>
              <TabsTrigger value="menu" className="flex items-center gap-1.5 md:gap-2 py-2.5 px-3 text-xs md:text-sm whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px]" aria-label="Menu">
                <Utensils className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Menu</span>
              </TabsTrigger>
              <TabsTrigger value="team" className="flex items-center gap-1.5 md:gap-2 py-2.5 px-3 text-xs md:text-sm whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px]" aria-label="Team">
                <UsersRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Team</span>
              </TabsTrigger>
              <TabsTrigger value="operations" className="flex items-center gap-1.5 md:gap-2 py-2.5 px-3 text-xs md:text-sm whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px]" aria-label="Operations, inventory payments and events">
                <Boxes className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Operations</span>
                <span className="hidden lg:inline text-[10px] text-muted-foreground font-normal">(Inventory · Payments · Events)</span>
              </TabsTrigger>
              <TabsTrigger value="insights" className="flex items-center gap-1.5 md:gap-2 py-2.5 px-3 text-xs md:text-sm whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px]" aria-label="Insights">
                <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Insights</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-1.5 md:gap-2 py-2.5 px-3 text-xs md:text-sm whitespace-nowrap data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px]" aria-label="Settings">
                <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Settings</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="mt-6 md:mt-8 min-h-[400px]">
            <TabsContent value="overview" className="space-y-6 md:space-y-8 mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg">
              <GlobalErrorBoundary level="component" fallback={<SectionErrorFallback title="overview" />}>
                {loadingOverview ? (
                  <TabSkeleton lines={2} />
                ) : (
                  <>
                    <OverviewCards stats={overviewStats} isLoading={loadingOverview} />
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
                      onTabChange={(tab) => {
                        // Map legacy tab names to new primary tabs — preserves deep-link
                        const map: Record<string, PrimaryTab> = {
                          reservations: "service",
                          waitlist: "service",
                          menu: "menu",
                          staff: "team",
                          inventory: "operations",
                          payments: "operations",
                          events: "operations",
                          analytics: "insights",
                          settings: "settings",
                          overview: "overview"
                        };
                        const primary = map[tab] || "overview";
                        handlePrimaryTabChange(primary);
                        if (tab === "reservations") handleServiceChange("reservations");
                        if (tab === "waitlist") handleServiceChange("waitlist");
                        if (tab === "inventory") handleOperationsChange("inventory");
                        if (tab === "payments") handleOperationsChange("payments");
                        if (tab === "events") handleOperationsChange("events");
                      }}
                      onRestaurantSelect={setSelectedRestaurant}
                    />
                  </>
                )}
              </GlobalErrorBoundary>
            </TabsContent>

            <TabsContent value="service" className="space-y-6 mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg">
              <GlobalErrorBoundary level="component" fallback={<SectionErrorFallback title="service" />}>
                {!selectedRestaurant ? (
                  <TabSkeleton />
                ) : (
                  <Tabs value={serviceSubTab} onValueChange={handleServiceChange} className="w-full">
                    <TabsList className="inline-flex h-10 p-1">
                      <TabsTrigger value="reservations" className="gap-2">
                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                        Reservations
                      </TabsTrigger>
                      <TabsTrigger value="waitlist" className="gap-2">
                        <UsersRound className="h-4 w-4" aria-hidden="true" />
                        Waitlist
                      </TabsTrigger>
                    </TabsList>
                    <div className="mt-6">
                      <TabsContent value="reservations" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
                        <ReservationsTab restaurantId={selectedRestaurant?.id} />
                      </TabsContent>
                      <TabsContent value="waitlist" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
                        <WaitlistManagement restaurantId={selectedRestaurant?.id || ''} />
                      </TabsContent>
                    </div>
                  </Tabs>
                )}
              </GlobalErrorBoundary>
            </TabsContent>

            <TabsContent value="menu" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg">
              <GlobalErrorBoundary level="component" fallback={<SectionErrorFallback title="menu" />}>
                {!selectedRestaurant ? <TabSkeleton /> : <MenuTab restaurantId={selectedRestaurant?.id} />}
              </GlobalErrorBoundary>
            </TabsContent>

            <TabsContent value="team" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg">
              <GlobalErrorBoundary level="component" fallback={<SectionErrorFallback title="team" />}>
                {!selectedRestaurant ? <TabSkeleton /> : <StaffManagement restaurantId={selectedRestaurant?.id} />}
              </GlobalErrorBoundary>
            </TabsContent>

            <TabsContent value="operations" className="space-y-6 mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg">
              <GlobalErrorBoundary level="component" fallback={<SectionErrorFallback title="operations" />}>
                {!selectedRestaurant ? (
                  <TabSkeleton />
                ) : (
                  <Tabs value={operationsSubTab} onValueChange={handleOperationsChange} className="w-full">
                    <TabsList className="inline-flex h-10 p-1 overflow-x-auto">
                      <TabsTrigger value="inventory" className="gap-2 whitespace-nowrap">Inventory</TabsTrigger>
                      <TabsTrigger value="payments" className="gap-2 whitespace-nowrap">Payments</TabsTrigger>
                      <TabsTrigger value="events" className="gap-2 whitespace-nowrap">Events</TabsTrigger>
                    </TabsList>
                    <div className="mt-6">
                      <TabsContent value="inventory" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
                        <InventoryDashboard restaurantId={selectedRestaurant?.id} />
                      </TabsContent>
                      <TabsContent value="payments" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
                        <PaymentsTab restaurantId={selectedRestaurant?.id} />
                      </TabsContent>
                      <TabsContent value="events" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
                        <SpecialEventsTab restaurantId={selectedRestaurant?.id} />
                      </TabsContent>
                    </div>
                  </Tabs>
                )}
              </GlobalErrorBoundary>
            </TabsContent>

            <TabsContent value="insights" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg">
              <GlobalErrorBoundary level="component" fallback={<SectionErrorFallback title="insights" />}>
                {!selectedRestaurant ? <TabSkeleton /> : <EnhancedAnalytics restaurantId={selectedRestaurant?.id} />}
              </GlobalErrorBoundary>
            </TabsContent>

            <TabsContent value="settings" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-lg">
              <GlobalErrorBoundary level="component" fallback={<SectionErrorFallback title="settings" />}>
                <div className="space-y-6">
                  <SubscriptionStatusCard 
                    subscription={partnerSubscription} 
                    onUpgrade={handleUpgradeSubscription}
                    onManage={handleManageSubscription}
                  />
                  {selectedRestaurant ? (
                    <RestaurantCustomizer restaurant={selectedRestaurant} />
                  ) : (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Restaurant Settings</CardTitle>
                        <CardDescription>Select a restaurant to customize its profile, hours, and appearance.</CardDescription>
                      </CardHeader>
                    </Card>
                  )}
                </div>
              </GlobalErrorBoundary>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </Container>
  );
}
