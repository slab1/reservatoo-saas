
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
    isLoading: dataLoading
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
