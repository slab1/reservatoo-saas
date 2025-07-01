import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { AlertCircle, Home } from "lucide-react";
import { RestaurantsTable } from "@/components/admin/RestaurantsTable";
import { ReservationsTable } from "@/components/admin/ReservationsTable";
import { LocationsTable } from "@/components/admin/LocationsTable";
import { UsersTable } from "@/components/admin/UsersTable";
import { DemoPaymentForm } from "@/components/admin/DemoPaymentForm";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { DatabaseSeeder } from "@/components/admin/DatabaseSeeder";
import StaffDashboard from "@/pages/StaffDashboard";
import StaffPage from "@/pages/StaffPage";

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
  const canManageDatabase = user.role === 'superadmin';
  const canManageStaff = user.role === 'admin' || user.role === 'superadmin';
  // Remove this line if "restaurant_owner" is not a valid role for admin page access
  const isRestaurantOwner = false;

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full">
        <AdminSidebar 
          user={user} 
          activeTab={activeTab} 
          onTabChange={handleTabChange}
          canManageUsers={canManageUsers}
          canCreateDemoPayments={canCreateDemoPayments}
          canManageDatabase={canManageDatabase}
          canManageStaff={canManageStaff}
          isRestaurantOwner={isRestaurantOwner}
        />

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
              <AdminOverview 
                onTabChange={handleTabChange}
                canManageUsers={canManageUsers}
                canCreateDemoPayments={canCreateDemoPayments}
                canManageStaff={canManageStaff}
              />
            )}

            {activeTab === "restaurants" && <RestaurantsTable />}
            {activeTab === "locations" && <LocationsTable />}
            {activeTab === "reservations" && <ReservationsTable />}
            {canManageUsers && activeTab === "users" && <UsersTable />}
            {canCreateDemoPayments && activeTab === "payments" && <DemoPaymentForm />}
            {canManageDatabase && activeTab === "database" && <DatabaseSeeder />}
            {canManageStaff && activeTab === "staff-dashboard" && <StaffDashboard />}
            {canManageStaff && activeTab === "staff" && <StaffPage />}
            
            {isRestaurantOwner && activeTab === "restaurant-owner" && (
              <div className="p-8 bg-white rounded shadow">
                <h2 className="text-2xl font-bold mb-4">Restaurant Owner Dashboard</h2>
                <p className="mb-4">Welcome! Here you can manage your restaurant profile, view analytics, and access owner resources.</p>
                <Button asChild className="mb-2">
                  <a href="/owner/profile">Manage Restaurant Profile</a>
                </Button>
                <Button asChild variant="outline">
                  <a href="/owner/analytics">View Analytics</a>
                </Button>
              </div>
            )}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
