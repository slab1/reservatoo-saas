
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart, 
  Bar, 
  LineChart,
  Line,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell
} from 'recharts';
import { CalendarDays, Clock, TrendingUp, Users } from "lucide-react";

const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

type AnalyticsProps = {
  reservationsData: any[];
  timeRange: 'week' | 'month' | 'year';
}

export function AnalyticsDashboard({ 
  reservationsData = [],
  timeRange = 'week'
}: AnalyticsProps) {
  const [activeTab, setActiveTab] = useState('reservations');

  // Process data for charts
  const processReservationsByDate = () => {
    const now = new Date();
    const dateFormat: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    
    // Create a map to count reservations by date
    const reservationsByDate = new Map();
    
    // Filter based on time range
    const filteredData = reservationsData.filter(reservation => {
      const reservationDate = new Date(reservation.reservation_date);
      
      if (timeRange === 'week') {
        const oneWeekAgo = new Date(now);
        oneWeekAgo.setDate(now.getDate() - 7);
        return reservationDate >= oneWeekAgo;
      } else if (timeRange === 'month') {
        const oneMonthAgo = new Date(now);
        oneMonthAgo.setMonth(now.getMonth() - 1);
        return reservationDate >= oneMonthAgo;
      } else if (timeRange === 'year') {
        const oneYearAgo = new Date(now);
        oneYearAgo.setFullYear(now.getFullYear() - 1);
        return reservationDate >= oneYearAgo;
      }
      
      return true;
    });
    
    // Group by date
    filteredData.forEach(reservation => {
      const date = new Date(reservation.reservation_date);
      const dateString = date.toLocaleDateString('en-US', dateFormat);
      
      if (reservationsByDate.has(dateString)) {
        reservationsByDate.set(dateString, reservationsByDate.get(dateString) + 1);
      } else {
        reservationsByDate.set(dateString, 1);
      }
    });
    
    // Convert map to array for Recharts
    return Array.from(reservationsByDate, ([date, count]) => ({ date, count }));
  };

  const processByPartySize = () => {
    const partySizeCounts = new Map();
    
    reservationsData.forEach(reservation => {
      const partySize = reservation.party_size;
      
      if (partySizeCounts.has(partySize)) {
        partySizeCounts.set(partySize, partySizeCounts.get(partySize) + 1);
      } else {
        partySizeCounts.set(partySize, 1);
      }
    });
    
    return Array.from(partySizeCounts, ([size, count]) => ({ 
      name: `${size} people`, 
      value: count 
    }));
  };

  const processByStatus = () => {
    const statusCounts = new Map();
    
    reservationsData.forEach(reservation => {
      const status = reservation.status;
      
      if (statusCounts.has(status)) {
        statusCounts.set(status, statusCounts.get(status) + 1);
      } else {
        statusCounts.set(status, 1);
      }
    });
    
    return Array.from(statusCounts, ([status, count]) => ({ 
      name: status.charAt(0).toUpperCase() + status.slice(1), 
      value: count 
    }));
  };

  const processByHourOfDay = () => {
    const hourCounts = new Map();
    
    // Initialize all hours with 0
    for (let i = 0; i < 24; i++) {
      hourCounts.set(i, 0);
    }
    
    reservationsData.forEach(reservation => {
      const time = reservation.reservation_time;
      const hour = parseInt(time.split(':')[0], 10);
      
      hourCounts.set(hour, hourCounts.get(hour) + 1);
    });
    
    return Array.from(hourCounts, ([hour, count]) => ({ 
      hour: `${hour}:00`, 
      count 
    }));
  };

  const reservationsByDate = processReservationsByDate();
  const reservationsByPartySize = processByPartySize();
  const reservationsByStatus = processByStatus();
  const reservationsByHour = processByHourOfDay();

  // Calculate some key metrics
  const totalReservations = reservationsData.length;
  const averagePartySize = totalReservations > 0 
    ? Math.round(reservationsData.reduce((sum, res) => sum + res.party_size, 0) / totalReservations * 10) / 10 
    : 0;
  const pendingCount = reservationsData.filter(res => res.status === 'pending').length;
  const confirmedCount = reservationsData.filter(res => res.status === 'confirmed').length;

  // Most popular time
  let mostPopularHour = { hour: '', count: 0 };
  if (reservationsByHour.length) {
    mostPopularHour = reservationsByHour.reduce((max, current) => 
      current.count > max.count ? current : max, { hour: '', count: 0 });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reservations</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalReservations}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {pendingCount > 0 && `${pendingCount} pending`}
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Confirmed</CardTitle>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{confirmedCount}</div>
            <p className="text-xs text-muted-foreground mt-1">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              {confirmedCount > 0 && Math.round((confirmedCount / totalReservations) * 100)}% confirmation rate
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-amber-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Party Size</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{averagePartySize}</div>
            <p className="text-xs text-muted-foreground mt-1">
              people per reservation
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-purple-500">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Peak Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mostPopularHour.hour}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {mostPopularHour.count} reservations at this hour
            </p>
          </CardContent>
        </Card>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="reservations">Reservations Over Time</TabsTrigger>
          <TabsTrigger value="partySize">Party Sizes</TabsTrigger>
          <TabsTrigger value="status">Status Breakdown</TabsTrigger>
          <TabsTrigger value="timeOfDay">Time Distribution</TabsTrigger>
        </TabsList>
        
        <TabsContent value="reservations" className="p-0">
          <Card>
            <CardHeader>
              <CardTitle>Reservations Over Time</CardTitle>
              <CardDescription>
                Number of reservations by date
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[300px]">
              {reservationsByDate.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={reservationsByDate}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="count" 
                      name="Reservations" 
                      stroke="#4F46E5" 
                      activeDot={{ r: 8 }} 
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">No reservation data available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="partySize" className="p-0">
          <Card>
            <CardHeader>
              <CardTitle>Reservations by Party Size</CardTitle>
              <CardDescription>
                Distribution of different party sizes
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[300px]">
              {reservationsByPartySize.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={reservationsByPartySize}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      nameKey="name"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {reservationsByPartySize.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">No party size data available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="status" className="p-0">
          <Card>
            <CardHeader>
              <CardTitle>Reservation Status</CardTitle>
              <CardDescription>
                Breakdown of reservation statuses
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[300px]">
              {reservationsByStatus.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={reservationsByStatus}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      nameKey="name"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {reservationsByStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">No status data available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="timeOfDay" className="p-0">
          <Card>
            <CardHeader>
              <CardTitle>Reservations by Time of Day</CardTitle>
              <CardDescription>
                Distribution of reservations across hours
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[300px]">
              {reservationsByHour.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={reservationsByHour}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hour" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" name="Reservations" fill="#4F46E5" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-muted-foreground">No time of day data available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
