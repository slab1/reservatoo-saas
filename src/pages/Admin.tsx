import { useState, useEffect, lazy, Suspense } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { RestaurantsTable } from "@/components/admin/RestaurantsTable";
import { LocationsTable } from "@/components/admin/LocationsTable";
import { UsersTable } from "@/components/admin/UsersTable";
import { ReservationsTable } from "@/components/admin/ReservationsTable";
import { SystemHealthDashboard } from "@/components/admin/SystemHealthDashboard";
import { DemoPaymentForm } from '@/components/admin/DemoPaymentForm';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useAuth } from '@/hooks/use-auth';
import { AdvancedAnalyticsDashboard } from '@/components/analytics/AdvancedAnalyticsDashboard';
import { BusinessAnalyticsDashboard } from '@/components/analytics/BusinessAnalyticsDashboard';
import { RealTimeMetrics } from '@/components/analytics/RealTimeMetrics';
import { ReservationsTab } from '@/components/restaurant-owner/ReservationsTab';
import { ReviewsList } from '@/components/reviews/ReviewsList';
import { ErrorHandler } from '@/utils/error-handling';
import { supabase } from '@/integrations/supabase/client';

// Lazy load components to prevent circular dependencies and module fetch issues
const StaffDashboard = lazy(() => import('@/pages/StaffDashboard'));
const RestaurantOwner = lazy(() => import('@/pages/RestaurantOwner'));
const MarketingHub = lazy(() => import('@/pages/MarketingHub'));

export default function Admin() {
  const { user } = useAuth();
  const [restaurants, setRestaurants] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [isDatabaseConfigured, setIsDatabaseConfigured] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  // Permission checks
  const canManageUsers = user?.role === 'system_admin' || user?.role === 'superadmin';
  const canCreateDemoPayments = user?.role === 'system_admin' || user?.role === 'superadmin';
  const canManageDatabase = user?.role === 'system_admin' || user?.role === 'superadmin';
  const canManageStaff = user?.role === 'restaurant_manager' || user?.role === 'system_admin' || user?.role === 'superadmin';
  const isRestaurantOwner = user?.role === 'restaurant_owner' || user?.role === 'restaurant_manager' || user?.role === 'system_admin' || user?.role === 'superadmin';

  useEffect(() => {
    const fetchAdminData = async () => {
      setLoading(true);
      
      try {
        const [restaurantsData, reservationsData, profilesData] = await Promise.all([
          supabase.from('restaurants').select('*'),
          supabase.from('reservations').select('*'),
          supabase.from('profiles').select('*')
        ]);

        if (restaurantsData.error) throw restaurantsData.error;
        if (reservationsData.error) throw reservationsData.error;
        if (profilesData.error) throw profilesData.error;

        setRestaurants(restaurantsData.data || []);
        setReservations(reservationsData.data || []);
        setProfiles(profilesData.data || []);
        
        // Check if database is configured
        setIsDatabaseConfigured(restaurantsData.data && restaurantsData.data.length > 0);

      } catch (error) {
        ErrorHandler.handle(error, { context: 'fetchAdminData' });
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchAdminData();
    }
  }, [user]);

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
              <Suspense fallback={
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
              }>
                <StaffDashboard />
              </Suspense>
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
                <Suspense fallback={
                  <div className="flex items-center justify-center p-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                  </div>
                }>
                  <RestaurantOwner />
                </Suspense>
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
              <Suspense fallback={
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
              }>
                <MarketingHub />
              </Suspense>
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
              <div className="text-muted-foreground">Database management tools have been removed for production.</div>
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
    <SidebarProvider key={user.id}>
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
              {loading ? (
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
              ) : (
                renderTabContent()
              )}
            </div>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
