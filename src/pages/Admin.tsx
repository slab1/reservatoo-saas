import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from '@/integrations/supabase/client';
import { DatabaseSeeder } from '@/components/admin/DatabaseSeeder';
import { SystemHealthDashboard } from '@/components/admin/SystemHealthDashboard';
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

export default function Admin() {
  const { user } = useAuth();
  const [restaurants, setRestaurants] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [locations, setLocations] = useState([]);
  const [newRestaurant, setNewRestaurant] = useState({ name: '', cuisine: '', location_id: '' });
  const [newLocation, setNewLocation] = useState({ 
    address: '', 
    city: '', 
    state: '', 
    phone: '', 
    restaurant_id: '',
    zip: ''
  });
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

        const { data: locationsData, error: locationsError } = await supabase.from('restaurant_locations').select('*');
        if (locationsError) throw locationsError;
        setLocations(locationsData || []);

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

  const handleRestaurantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('restaurants')
        .insert(newRestaurant);

      if (error) throw error;

      setRestaurants([...restaurants, newRestaurant]);
      setNewRestaurant({ name: '', cuisine: '', location_id: '' });
      toast.success("Restaurant added successfully!");
    } catch (error) {
      console.error("Error adding restaurant:", error);
      toast.error("Failed to add restaurant. Please check the console for details.");
    }
  };

  const handleLocationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('restaurant_locations')
        .insert(newLocation);

      if (error) throw error;

      setLocations([...locations, newLocation]);
      setNewLocation({ 
        address: '', 
        city: '', 
        state: '', 
        phone: '', 
        restaurant_id: '',
        zip: ''
      });
      toast.success("Location added successfully!");
    } catch (error) {
      console.error("Error adding location:", error);
      toast.error("Failed to add location. Please check the console for details.");
    }
  };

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
