
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Utensils, CalendarDays, MapPin, DollarSign, Menu } from "lucide-react";
import { ReservationsTable } from "@/components/admin/ReservationsTable";
import { LocationsTable } from "@/components/admin/LocationsTable";
import { OverviewTab } from "@/components/restaurant-owner/OverviewTab";
import { MenuTab } from "@/components/restaurant-owner/MenuTab";
import { PaymentsTab } from "@/components/restaurant-owner/PaymentsTab";
import { useDashboardData } from "@/components/restaurant-owner/useDashboardData";
import { Skeleton } from "@/components/ui/skeleton";

export default function RestaurantOwner() {
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  
  // Use the custom hook to manage dashboard data
  const {
    restaurants,
    reservations,
    totalReservations,
    pendingReservations,
    totalLocations,
    isLoading: dataLoading,
    loadDashboardData
  } = useDashboardData(user);

  useEffect(() => {
    // Redirect if not a restaurant owner
    if (!authLoading && user) {
      if (user.role !== 'manager') {
        toast.error("You don't have permission to access this page");
        navigate("/");
      }
    } else if (!authLoading && !user) {
      toast.error("Please login to access this page");
      navigate("/login");
    }
  }, [user, authLoading, navigate]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  if (authLoading || dataLoading) {
    return (
      <div className="container mx-auto py-10 px-4">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'manager') {
    return null;
  }

  return (
    <div className="container mx-auto py-10 px-4">
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Restaurant Management Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your restaurants, reservations, and locations.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="inline-flex h-10 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground">
            <TabsTrigger value="overview" className="inline-flex items-center justify-center whitespace-nowrap px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">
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

          <TabsContent value="overview">
            <OverviewTab 
              restaurants={restaurants}
              totalLocations={totalLocations}
              totalReservations={totalReservations}
              pendingReservations={pendingReservations}
              onTabChange={handleTabChange}
            />
          </TabsContent>

          <TabsContent value="reservations">
            <ReservationsTable />
          </TabsContent>

          <TabsContent value="locations">
            <LocationsTable />
          </TabsContent>

          <TabsContent value="menu">
            <MenuTab restaurants={restaurants} />
          </TabsContent>

          <TabsContent value="payments">
            <PaymentsTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
