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
              <form onSubmit={handleRestaurantSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Restaurant Name</Label>
                  <Input
                    type="text"
                    id="name"
                    value={newRestaurant.name}
                    onChange={(e) => setNewRestaurant({ ...newRestaurant, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="cuisine">Cuisine</Label>
                  <Input
                    type="text"
                    id="cuisine"
                    value={newRestaurant.cuisine}
                    onChange={(e) => setNewRestaurant({ ...newRestaurant, cuisine: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="location_id">Location ID</Label>
                  <Input
                    type="text"
                    id="location_id"
                    value={newRestaurant.location_id}
                    onChange={(e) => setNewRestaurant({ ...newRestaurant, location_id: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit">Add Restaurant</Button>
              </form>
              <div className="mt-4">
                <h3 className="text-xl font-semibold mb-2">Current Restaurants</h3>
                <ul>
                  {restaurants.map((restaurant: any) => (
                    <li key={restaurant.id} className="py-2 border-b">
                      {restaurant.name} ({restaurant.cuisine})
                    </li>
                  ))}
                </ul>
              </div>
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
              <ul>
                {reservations.map((reservation: any) => (
                  <li key={reservation.id} className="py-2 border-b">
                    Reservation ID: {reservation.id} - Date: {reservation.reservation_date}
                  </li>
                ))}
              </ul>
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
              <ul>
                {profiles.map((profile: any) => (
                  <li key={profile.id} className="py-2 border-b">
                    {profile.email} - {profile.role}
                  </li>
                ))}
              </ul>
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
              <form onSubmit={handleLocationSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="address">Address</Label>
                  <Input
                    type="text"
                    id="address"
                    value={newLocation.address}
                    onChange={(e) => setNewLocation({ ...newLocation, address: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    type="text"
                    id="city"
                    value={newLocation.city}
                    onChange={(e) => setNewLocation({ ...newLocation, city: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input
                    type="text"
                    id="state"
                    value={newLocation.state}
                    onChange={(e) => setNewLocation({ ...newLocation, state: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    type="text"
                    id="phone"
                    value={newLocation.phone}
                    onChange={(e) => setNewLocation({ ...newLocation, phone: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="restaurant_id">Restaurant ID</Label>
                  <Input
                    type="text"
                    id="restaurant_id"
                    value={newLocation.restaurant_id}
                    onChange={(e) => setNewLocation({ ...newLocation, restaurant_id: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="zip">ZIP Code</Label>
                  <Input
                    type="text"
                    id="zip"
                    value={newLocation.zip}
                    onChange={(e) => setNewLocation({ ...newLocation, zip: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit">Add Location</Button>
              </form>
              <div className="mt-4">
                <h3 className="text-xl font-semibold mb-2">Current Locations</h3>
                <ul>
                  {locations.map((location: any) => (
                    <li key={location.id} className="py-2 border-b">
                      {location.address}, {location.city}, {location.state}
                    </li>
                  ))}
                </ul>
              </div>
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
