
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarHeader, 
  SidebarMenu, 
  SidebarMenuItem, 
  SidebarMenuButton, 
  SidebarProvider, 
  SidebarInset,
  SidebarTrigger 
} from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage
} from "@/components/ui/breadcrumb";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { 
  LayoutDashboard, 
  Users, 
  Utensils, 
  CalendarDays, 
  MapPin, 
  CreditCard, 
  LogOut,
  LifeBuoy,
  Settings,
  Home,
  AlertCircle
} from "lucide-react";
import { RestaurantsTable } from "@/components/admin/RestaurantsTable";
import { ReservationsTable } from "@/components/admin/ReservationsTable";
import { LocationsTable } from "@/components/admin/LocationsTable";
import { UsersTable } from "@/components/admin/UsersTable";
import { DemoPaymentForm } from "@/components/admin/DemoPaymentForm";

export default function Admin() {
  // Get tab from URL query param
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || "overview";
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(initialTab);

  // Update URL when tab changes
  useEffect(() => {
    if (activeTab !== "overview") {
      setSearchParams({ tab: activeTab });
    } else {
      setSearchParams({});
    }
  }, [activeTab, setSearchParams]);

  // Update active tab when URL changes
  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) {
      setActiveTab(tabFromUrl);
    } else {
      setActiveTab("overview");
    }
  }, [searchParams]);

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
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Admin Dashboard</CardTitle>
            <CardDescription>
              You need proper permissions to access this page.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-8 space-y-4">
            <AlertCircle className="h-12 w-12 text-muted-foreground" />
            <div className="text-center">
              <h3 className="text-lg font-semibold">Access Denied</h3>
              <p className="text-muted-foreground mt-1">You don't have permission to view this page.</p>
            </div>
            <div className="flex gap-3 mt-4">
              <Button variant="outline" onClick={() => navigate('/')}>
                <Home className="mr-2 h-4 w-4" />
                Go to Homepage
              </Button>
              <Button onClick={() => navigate('/login')}>
                Sign In with Different Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if user can access different tabs
  const canManageUsers = user.role === 'admin' || user.role === 'superadmin';
  const canCreateDemoPayments = user.role === 'superadmin';
  
  // Get user's initials for avatar
  const getInitials = () => {
    if (!user) return "U";
    const nameParts = user.email.split('@')[0].split('.');
    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase();
    }
    return user.email.substring(0, 2).toUpperCase();
  };

  // Fix for the signOut method - now using direct navigation instead
  const handleSignOut = () => {
    // Navigate to login page
    navigate("/login");
  };

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full">
        <Sidebar>
          <SidebarHeader className="flex flex-col items-center justify-center pt-6">
            <div className="flex flex-col items-center space-y-2 px-4 py-2">
              <Avatar className="h-12 w-12">
                <AvatarImage src="" />
                <AvatarFallback className="bg-primary text-primary-foreground">{getInitials()}</AvatarFallback>
              </Avatar>
              <div className="space-y-1 text-center">
                <h2 className="text-lg font-semibold tracking-tight">
                  {user.email.split('@')[0]}
                </h2>
                <p className="text-xs text-muted-foreground capitalize">
                  {user.role} Account
                </p>
              </div>
            </div>
          </SidebarHeader>

          <SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "overview" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => setActiveTab("overview")}
                >
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  <span>Overview</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "restaurants" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => setActiveTab("restaurants")}
                >
                  <Utensils className="mr-2 h-4 w-4" />
                  <span>Restaurants</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "locations" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => setActiveTab("locations")}
                >
                  <MapPin className="mr-2 h-4 w-4" />
                  <span>Locations</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "reservations" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => setActiveTab("reservations")}
                >
                  <CalendarDays className="mr-2 h-4 w-4" />
                  <span>Reservations</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              {canManageUsers && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className={activeTab === "users" ? "bg-accent text-accent-foreground" : ""}
                    onClick={() => setActiveTab("users")}
                  >
                    <Users className="mr-2 h-4 w-4" />
                    <span>Users</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              
              {canCreateDemoPayments && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className={activeTab === "payments" ? "bg-accent text-accent-foreground" : ""}
                    onClick={() => setActiveTab("payments")}
                  >
                    <CreditCard className="mr-2 h-4 w-4" />
                    <span>Payments</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
            </SidebarMenu>
            
            <Separator className="my-4" />
            
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => navigate("/restaurant-owner")}
                >
                  <Utensils className="mr-2 h-4 w-4" />
                  <span>Restaurant Owner</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => navigate("/help")}
                >
                  <LifeBuoy className="mr-2 h-4 w-4" />
                  <span>Help</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={handleSignOut}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>

          <SidebarFooter>
            <div className="flex items-center justify-between px-4 py-2">
              <div className="text-xs text-muted-foreground">
                Admin Dashboard
                <p className="text-xs">v1.0.0</p>
              </div>
              <SidebarTrigger />
            </div>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="flex-1 overflow-auto">
          <div className="container py-6 md:py-10">
            {/* Breadcrumb navigation */}
            <Breadcrumb className="mb-6">
              <BreadcrumbItem>
                <BreadcrumbLink to="/">Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbItem>
                <BreadcrumbLink to="/admin">Admin Dashboard</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbItem>
                <BreadcrumbPage>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</BreadcrumbPage>
              </BreadcrumbItem>
            </Breadcrumb>
            
            <div className="mb-10">
              <h1 className="text-3xl font-bold tracking-tight">Restaurant Management Dashboard</h1>
              <p className="text-muted-foreground">
                Manage your restaurants, reservations, and users.
              </p>
            </div>

            {activeTab === "overview" && (
              <div className="space-y-4">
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
              </div>
            )}

            {activeTab === "restaurants" && <RestaurantsTable />}
            {activeTab === "locations" && <LocationsTable />}
            {activeTab === "reservations" && <ReservationsTable />}
            {canManageUsers && activeTab === "users" && <UsersTable />}
            {canCreateDemoPayments && activeTab === "payments" && <DemoPaymentForm />}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
