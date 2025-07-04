import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { supabase } from '@/integrations/supabase/client';
import { DatabaseSeeder } from '@/components/admin/DatabaseSeeder';
import { SystemHealthDashboard } from '@/components/admin/SystemHealthDashboard';
import StaffDashboard from '@/pages/StaffDashboard';
import RestaurantOwner from '@/pages/RestaurantOwner';
import { DemoPaymentForm } from '@/components/admin/DemoPaymentForm';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useAuth } from '@/hooks/use-auth';
import { AdvancedAnalyticsDashboard } from '@/components/analytics/AdvancedAnalyticsDashboard';
import { BusinessAnalyticsDashboard } from '@/components/analytics/BusinessAnalyticsDashboard';
import { RealTimeMetrics } from '@/components/analytics/RealTimeMetrics';
import { UsersTable } from '@/components/admin/UsersTable';
import { RestaurantsTable } from '@/components/admin/RestaurantsTable';
import { ReservationsTab } from '@/components/restaurant-owner/ReservationsTab';
import { LocationsTable } from '@/components/admin/LocationsTable';
import MarketingHub from '@/pages/MarketingHub';
import { ReviewsList } from '@/components/reviews/ReviewsList';

export default function Admin() {
  const { user } = useAuth();
  const [restaurants, setRestaurants] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [isDatabaseConfigured, setIsDatabaseConfigured] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Permission checks
  const canManageUsers = user?.role === 'admin' || user?.role === 'superadmin';
  const canCreateDemoPayments = user?.role === 'admin' || user?.role === 'superadmin';
  const canManageDatabase = user?.role === 'admin' || user?.role === 'superadmin';
  const canManageStaff = user?.role === 'manager' || user?.role === 'admin' || user?.role === 'superadmin';
  const isRestaurantOwner = user?.role === 'manager' || user?.role === 'admin' || user?.role === 'superadmin';

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const { data: restaurantsData, error: restaurantsError } = await supabase.from('restaurants').select('*');
        if (restaurantsError) throw restaurantsError;
        setRestaurants(restaurantsData || []);

        const { data: reservationsData, error: reservationsError } = await supabase.from('reservations').select('*');
        if (reservationsError) throw reservationsError;
        setReservations(reservationsData || []);

        const { data: profilesData, error: profilesError } = await supabase.from('profiles').select('*');
        if (profilesError) throw profilesError;
        setProfiles(profilesData || []);
        
        // Check if the database is configured by checking if there are any restaurants
        // This is a simple check; you can enhance it based on your requirements

        const { data, error } = await supabase
          .from('restaurants')
          .select('id')
          .limit(1);

        setIsDatabaseConfigured(!error && data && data.length > 0);

      } catch (error) {
        console.error("Error fetching admin data:", error);
        toast.error("Failed to fetch admin data. Please check the console for details.");
      }
    };

    fetchAdminData();
  }, []);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Admin Overview</CardTitle>
                <CardDescription>Quick statistics and summary</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="p-4 border rounded-md">
                  <div className="text-lg font-semibold">Total Restaurants</div>
                  <div className="text-2xl font-bold">{restaurants.length}</div>
                </div>
                <div className="p-4 border rounded-md">
                  <div className="text-lg font-semibold">Total Reservations</div>
                  <div className="text-2xl font-bold">{reservations.length}</div>
                </div>
                <div className="p-4 border rounded-md">
                  <div className="text-lg font-semibold">Total Users</div>
                  <div className="text-2xl font-bold">{profiles.length}</div>
                </div>
              </CardContent>
            </Card>
            <RealTimeMetrics />
          </div>
        );

      case 'analytics':
        return <AdvancedAnalyticsDashboard />;

      case 'business-intelligence':
        return <BusinessAnalyticsDashboard />;

      case 'restaurants':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Manage Restaurants</CardTitle>
              <CardDescription>Add, edit, or remove restaurants</CardDescription>
            </CardHeader>
            <CardContent>
              <RestaurantsTable />
            </CardContent>
          </Card>
        );

      case 'reservations':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Manage Reservations</CardTitle>
              <CardDescription>View, edit, or cancel reservations</CardDescription>
            </CardHeader>
            <CardContent>
             <ReservationsTab />
            </CardContent>
          </Card>
        );

      case 'users':
        return canManageUsers ? (
          <Card>
            <CardHeader>
              <CardTitle>Manage Users</CardTitle>
              <CardDescription>View, edit, or disable users</CardDescription>
            </CardHeader>
            <CardContent>
              <UsersTable />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to manage users</CardDescription>
            </CardHeader>
          </Card>
        );

      case 'staff':
        return canManageStaff ? (
          <Card>
            <CardHeader>
              <CardTitle>Staff Management</CardTitle>
              <CardDescription>View and manage staff members</CardDescription>
            </CardHeader>
            <CardContent>
              <StaffDashboard />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to manage staff</CardDescription>
            </CardHeader>
          </Card>
        );

        case 'restaurant-owner':
          return isRestaurantOwner ? (
            <Card>
              <CardHeader>
                <CardTitle>Restaurant Owner Management</CardTitle>
                <CardDescription>View and manage restaurant owners</CardDescription>
              </CardHeader>
              <CardContent>
                <RestaurantOwner />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don't have permission to manage restaurant owners</CardDescription>
              </CardHeader>
            </Card>
          );
      case 'reviews':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Manage Reviews</CardTitle>
              <CardDescription>View and moderate user reviews</CardDescription>
            </CardHeader>
            <CardContent>
              <ReviewsList restaurantId={''} />
            </CardContent>
          </Card>
        );

      case 'marketing':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Marketing Hub</CardTitle>
              <CardDescription>Manage marketing campaigns and promotions</CardDescription>
            </CardHeader>
            <CardContent>
              <MarketingHub />
            </CardContent>
          </Card>
        );
      case 'locations':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Manage Locations</CardTitle>
              <CardDescription>Add, edit, or remove restaurant locations</CardDescription>
            </CardHeader>
            <CardContent>
             <LocationsTable />
            </CardContent>
          </Card>
        );

      case 'demo-payments':
        return canCreateDemoPayments ? (
          <Card>
            <CardHeader>
              <CardTitle>Demo Payments</CardTitle>
              <CardDescription>Create demo payments for testing</CardDescription>
            </CardHeader>
            <CardContent>
              <DemoPaymentForm />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to create demo payments</CardDescription>
            </CardHeader>
          </Card>
        );

      case 'database':
        return canManageDatabase ? (
          <Card>
            <CardHeader>
              <CardTitle>Database Setup</CardTitle>
              <CardDescription>Initialize database with sample data</CardDescription>
            </CardHeader>
            <CardContent>
              {isDatabaseConfigured ? (
                <div className="text-green-500">Database is already configured.</div>
              ) : (
                <DatabaseSeeder />
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to manage the database</CardDescription>
            </CardHeader>
          </Card>
        );

      case 'health':
        return <SystemHealthDashboard />;

      default:
        return (
          <Card>
            <CardHeader>
              <CardTitle>Welcome to Admin Dashboard</CardTitle>
              <CardDescription>Select a section from the sidebar to get started</CardDescription>
            </CardHeader>
          </Card>
        );
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>Please log in to access the admin dashboard</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AdminSidebar
          user={user}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          canManageUsers={canManageUsers}
          canCreateDemoPayments={canCreateDemoPayments}
          canManageDatabase={canManageDatabase}
          canManageStaff={canManageStaff}
          isRestaurantOwner={isRestaurantOwner}
        />
        <SidebarInset>
          <div className="container mx-auto py-10 px-4">
            <div className="max-w-7xl mx-auto">
              {renderTabContent()}
            </div>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
