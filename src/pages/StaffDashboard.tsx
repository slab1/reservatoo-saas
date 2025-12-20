import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Clock, Users, TrendingUp, AlertCircle, CheckCircle, XCircle, UserCheck } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { TableManagementDashboard } from '@/components/admin/TableManagementDashboard';

interface StaffStats {
  totalReservations: number;
  todaysReservations: number;
  upcomingReservations: number;
  completedToday: number;
  averagePartySize: number;
  popularTimes: string[];
}

interface Reservation {
  id: string;
  customer_id: string;
  reservation_date: string;
  reservation_time: string;
  guest_count: number;
  status: string;
  special_requests?: string;
  customer_name?: string;
  table_id?: string;
  table_number?: string;
}

export default function StaffDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<StaffStats>({
    totalReservations: 0,
    todaysReservations: 0,
    upcomingReservations: 0,
    completedToday: 0,
    averagePartySize: 0,
    popularTimes: []
  });
  const [todaysReservations, setTodaysReservations] = useState<Reservation[]>([]);
  const [upcomingReservations, setUpcomingReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const loadStats = useCallback(async () => {
    try {
      // Get user's restaurant assignments
      const { data: staffData, error: staffError } = await supabase
        .from('restaurant_staff')
        .select('restaurant_id')
        .eq('user_id', user?.id);

      if (staffError || !staffData?.length) {
        console.log('No restaurant assignments found');
        return;
      }

      const restaurantIds = staffData.map(s => s.restaurant_id);

      // Get reservations for assigned restaurants
      const today = new Date().toISOString().split('T')[0];
      const weekFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const { data: reservations, error: resError } = await supabase
        .from('reservations')
        .select(`
          id,
          reservation_date,
          reservation_time,
          guest_count,
          status,
          created_at
        `)
        .in('restaurant_id', restaurantIds);

      if (resError) throw resError;

      // Calculate statistics
      const todaysRes = reservations?.filter(r => r.reservation_date === today) || [];
      const upcomingRes = reservations?.filter(r =>
        r.reservation_date >= today && r.reservation_date <= weekFromNow
      ) || [];

      const totalReservations = reservations?.length || 0;
      const todaysReservations = todaysRes.length;
      const upcomingReservations = upcomingRes.length;
      const completedToday = todaysRes.filter(r => r.status === 'completed').length;
      const totalGuests: number = todaysRes.reduce((sum: number, r) => sum + r.guest_count, 0);
      const averagePartySize = todaysRes.length > 0 ? totalGuests / todaysRes.length : 0;

      // Find popular times (simplified)
      const timeSlots = todaysRes.reduce((acc, r) => {
        const hour = r.reservation_time.split(':')[0];
        acc[hour] = (acc[hour] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const popularTimes = Object.entries(timeSlots)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 3)
        .map(([hour]) => `${hour}:00`);

      setStats({
        totalReservations,
        todaysReservations,
        upcomingReservations,
        completedToday,
        averagePartySize: Number((averagePartySize as number).toFixed(1)),
        popularTimes
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }, [user?.id]);

  const loadTodaysReservations = useCallback(async () => {
    try {
      const today = selectedDate;

      const { data: staffData } = await supabase
        .from('restaurant_staff')
        .select('restaurant_id')
        .eq('user_id', user?.id);

      if (!staffData?.length) return;

      const restaurantIds = staffData.map(s => s.restaurant_id);

      const { data, error } = await supabase
        .from('reservations')
        .select(`
          id,
          customer_id,
          reservation_date,
          reservation_time,
          guest_count,
          status,
          special_requests,
          table_id,
          profiles:first_name,last_name,
          tables:table_number
        `)
        .in('restaurant_id', restaurantIds)
        .eq('reservation_date', today)
        .order('reservation_time', { ascending: true });

      if (error) throw error;

      const formattedReservations = (data || []).map(res => ({
        ...res,
        customer_name: res.profiles ? `${res.profiles.first_name} ${res.profiles.last_name}` : 'Unknown',
        table_number: res.tables?.table_number
      }));

      setTodaysReservations(formattedReservations);
    } catch (error) {
      console.error('Error loading today\'s reservations:', error);
    }
  }, [user?.id, selectedDate]);

  const loadUpcomingReservations = useCallback(async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      const { data: staffData } = await supabase
        .from('restaurant_staff')
        .select('restaurant_id')
        .eq('user_id', user?.id);

      if (!staffData?.length) return;

      const restaurantIds = staffData.map(s => s.restaurant_id);

      const { data, error } = await supabase
        .from('reservations')
        .select(`
          id,
          customer_id,
          reservation_date,
          reservation_time,
          guest_count,
          status,
          profiles:first_name,last_name
        `)
        .in('restaurant_id', restaurantIds)
        .gte('reservation_date', today)
        .lte('reservation_date', nextWeek)
        .eq('status', 'confirmed')
        .order('reservation_date', { ascending: true })
        .order('reservation_time', { ascending: true })
        .limit(10);

      if (error) throw error;

      const formattedReservations = (data || []).map(res => ({
        ...res,
        customer_name: res.profiles ? `${res.profiles.first_name} ${res.profiles.last_name}` : 'Unknown'
      }));

      setUpcomingReservations(formattedReservations);
    } catch (error) {
      console.error('Error loading upcoming reservations:', error);
    }
  }, [user?.id]);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      // Load statistics
      await loadStats();

      // Load today's reservations
      await loadTodaysReservations();

      // Load upcoming reservations
      await loadUpcomingReservations();
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [loadStats, loadTodaysReservations, loadUpcomingReservations]);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user, selectedDate, loadDashboardData]);

  const updateReservationStatus = async (reservationId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('reservations')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', reservationId);

      if (error) throw error;

      toast.success(`Reservation ${newStatus}`);
      loadDashboardData(); // Refresh data
    } catch (error) {
      console.error('Error updating reservation:', error);
      toast.error('Failed to update reservation');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { variant: 'secondary' as const, label: 'Pending', icon: Clock },
      confirmed: { variant: 'default' as const, label: 'Confirmed', icon: CheckCircle },
      seated: { variant: 'outline' as const, label: 'Seated', icon: UserCheck },
      completed: { variant: 'secondary' as const, label: 'Completed', icon: CheckCircle },
      cancelled: { variant: 'destructive' as const, label: 'Cancelled', icon: XCircle },
      no_show: { variant: 'destructive' as const, label: 'No Show', icon: AlertCircle }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <UserCheck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Staff Access Required</h2>
            <p className="text-gray-600 mb-4">
              Please log in with your staff account to access the dashboard.
            </p>
            <Button onClick={() => window.location.href = '/login'}>
              Sign In
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Staff Dashboard</h1>
          <p className="text-gray-600 mt-2">Manage reservations and monitor restaurant operations</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Reservations</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.todaysReservations}</div>
              <p className="text-xs text-muted-foreground">
                {stats.completedToday} completed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming (7 days)</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.upcomingReservations}</div>
              <p className="text-xs text-muted-foreground">
                Next week
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Party Size</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.averagePartySize}</div>
              <p className="text-xs text-muted-foreground">
                People per reservation
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Reservations</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalReservations}</div>
              <p className="text-xs text-muted-foreground">
                All time
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="today">Today's Schedule</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="tables">Table Management</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Popular Times */}
            {stats.popularTimes.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Popular Reservation Times Today</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {stats.popularTimes.map((time, index) => (
                      <Badge key={time} variant="outline" className="text-lg px-3 py-1">
                        #{index + 1} {time}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <Button variant="outline" className="h-20 flex-col">
                    <Calendar className="h-6 w-6 mb-2" />
                    New Reservation
                  </Button>
                  <Button variant="outline" className="h-20 flex-col">
                    <Users className="h-6 w-6 mb-2" />
                    Walk-in Guest
                  </Button>
                  <Button variant="outline" className="h-20 flex-col">
                    <Clock className="h-6 w-6 mb-2" />
                    Table Status
                  </Button>
                  <Button variant="outline" className="h-20 flex-col">
                    <TrendingUp className="h-6 w-6 mb-2" />
                    Reports
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="today" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Today's Reservations</CardTitle>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="px-3 py-1 border rounded"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {todaysReservations.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No reservations for today</p>
                ) : (
                  <div className="space-y-4">
                    {todaysReservations.map((reservation) => (
                      <div key={reservation.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-4">
                          <div className="text-center">
                            <div className="text-lg font-semibold">{reservation.reservation_time}</div>
                            <div className="text-sm text-gray-500">{reservation.guest_count} guests</div>
                          </div>
                          <div>
                            <div className="font-medium">{reservation.customer_name}</div>
                            {reservation.table_number && (
                              <div className="text-sm text-gray-600">Table {reservation.table_number}</div>
                            )}
                            {reservation.special_requests && (
                              <div className="text-sm text-orange-600">Special requests</div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {getStatusBadge(reservation.status)}

                          <div className="flex gap-1">
                            {reservation.status === 'confirmed' && (
                              <Button
                                size="sm"
                                onClick={() => updateReservationStatus(reservation.id, 'seated')}
                              >
                                Seat
                              </Button>
                            )}
                            {reservation.status === 'seated' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateReservationStatus(reservation.id, 'completed')}
                              >
                                Complete
                              </Button>
                            )}
                            {['confirmed', 'pending'].includes(reservation.status) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateReservationStatus(reservation.id, 'cancelled')}
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="upcoming" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Reservations (Next 7 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingReservations.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No upcoming reservations</p>
                ) : (
                  <div className="space-y-4">
                    {upcomingReservations.map((reservation) => (
                      <div key={reservation.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-4">
                          <div className="text-center">
                            <div className="text-sm text-gray-600">{reservation.reservation_date}</div>
                            <div className="text-lg font-semibold">{reservation.reservation_time}</div>
                          </div>
                          <div>
                            <div className="font-medium">{reservation.customer_name}</div>
                            <div className="text-sm text-gray-600">{reservation.guest_count} guests</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {getStatusBadge(reservation.status)}
                          <Button size="sm" variant="outline">
                            View Details
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tables" className="space-y-6">
            <TableManagementDashboard
              restaurantId="current-restaurant" // This should be dynamically determined
              locationId="current-location" // This should be dynamically determined
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
