import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Users, Utensils, CalendarDays, MapPin } from "lucide-react";
import { RestaurantsTable } from "@/components/admin/RestaurantsTable";
import { ReservationsTable } from "@/components/admin/ReservationsTable";
import { LocationsTable } from "@/components/admin/LocationsTable";
import { UsersTable } from "@/components/admin/UsersTable";

export default function Admin() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
<<<<<<< HEAD
    // Debug: log user and loading state
    console.log("Admin page loaded. isLoading:", isLoading, "user:", user);

    if (!isLoading) {
      if (!user) {
        toast.error("Please login to access this page");
        navigate("/login");
      } else if (!(user.role === "superadmin" || user.role === "admin" || user.role === "manager")) {
        toast.error(`You don't have permission to access this page. Your role is: ${user.role}`);
=======
    // Redirect if not admin, manager, or superadmin
    if (!isLoading && user) {
      if (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'superadmin') {
        toast.error("You don't have permission to access this page");
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
        navigate("/");
      }
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

<<<<<<< HEAD
  // Additional check: log if user doesn't meet role requirements
  if (!user || !(user.role === "superadmin" || user.role === "admin" || user.role === "manager")) {
    console.error("User not authorized:", user);
=======
  if (!user || (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'superadmin')) {
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
    return null;
  }

  // Check if user can access the users tab (only admin and superadmin)
  const canManageUsers = user.role === 'admin' || user.role === 'superadmin';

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
          <TabsList className="grid grid-cols-5 md:w-[750px]">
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
<<<<<<< HEAD
            {(user.role === "admin" || user.role === "superadmin") && (
=======
            {canManageUsers && (
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
              <TabsTrigger value="users">
                <Users className="mr-2 h-4 w-4" />
                Users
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
<<<<<<< HEAD
                {(user.role === "admin" || user.role === "superadmin") && (
=======
                {canManageUsers && (
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
                  <Button onClick={() => setActiveTab("users")}>Manage Users</Button>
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

<<<<<<< HEAD
          {(user.role === "admin" || user.role === "superadmin") && (
=======
          {canManageUsers && (
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
            <TabsContent value="users">
              <UsersTable />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
