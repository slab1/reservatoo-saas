
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Users, Utensils, CalendarDays, MapPin, CreditCard } from "lucide-react";
import { RestaurantsTable } from "@/components/admin/RestaurantsTable";
import { ReservationsTable } from "@/components/admin/ReservationsTable";
import { LocationsTable } from "@/components/admin/LocationsTable";
import { UsersTable } from "@/components/admin/UsersTable";
import { DemoPaymentForm } from "@/components/admin/DemoPaymentForm";

export default function Admin() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    // Redirect if not admin, manager, or superadmin
    if (!isLoading && user) {
      if (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'superadmin') {
        toast.error("You don't have permission to access this page");
        navigate("/");
      }
    } else if (!isLoading && !user) {
      toast.error("Please login to access this page");
      navigate("/login");
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!user || (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'superadmin')) {
    return null;
  }

  // Check if user can access different tabs
  const canManageUsers = user.role === 'admin' || user.role === 'superadmin';
  const canCreateDemoPayments = user.role === 'superadmin';

  return (
    <div className="container mx-auto py-10">
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Restaurant Management Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your restaurants, reservations, and users.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid grid-cols-6 md:w-[900px]">
            <TabsTrigger value="overview">
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="restaurants">
              <Utensils className="mr-2 h-4 w-4" />
              Restaurants
            </TabsTrigger>
            <TabsTrigger value="locations">
              <MapPin className="mr-2 h-4 w-4" />
              Locations
            </TabsTrigger>
            <TabsTrigger value="reservations">
              <CalendarDays className="mr-2 h-4 w-4" />
              Reservations
            </TabsTrigger>
            {canManageUsers && (
              <TabsTrigger value="users">
                <Users className="mr-2 h-4 w-4" />
                Users
              </TabsTrigger>
            )}
            {canCreateDemoPayments && (
              <TabsTrigger value="payments">
                <CreditCard className="mr-2 h-4 w-4" />
                Payments
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Restaurants</CardTitle>
                  <Utensils className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">0</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Locations</CardTitle>
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">0</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pending Reservations</CardTitle>
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">0</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">0</div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
                <CardDescription>Commonly used management tasks</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-4">
                <Button onClick={() => setActiveTab("restaurants")}>Manage Restaurants</Button>
                <Button onClick={() => setActiveTab("reservations")}>View Reservations</Button>
                <Button onClick={() => setActiveTab("locations")}>Manage Locations</Button>
                {canManageUsers && (
                  <Button onClick={() => setActiveTab("users")}>Manage Users</Button>
                )}
                {canCreateDemoPayments && (
                  <Button onClick={() => setActiveTab("payments")}>Create Demo Payment</Button>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="restaurants">
            <RestaurantsTable />
          </TabsContent>

          <TabsContent value="locations">
            <LocationsTable />
          </TabsContent>

          <TabsContent value="reservations">
            <ReservationsTable />
          </TabsContent>

          {canManageUsers && (
            <TabsContent value="users">
              <UsersTable />
            </TabsContent>
          )}

          {canCreateDemoPayments && (
            <TabsContent value="payments">
              <DemoPaymentForm />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
