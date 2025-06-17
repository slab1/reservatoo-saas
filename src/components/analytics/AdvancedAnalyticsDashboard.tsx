
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, TrendingDown, Users, DollarSign, Calendar, Clock, Star, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AnalyticsData {
  overview: {
    totalReservations: number;
    totalRevenue: number;
    averageRating: number;
    repeatCustomers: number;
    trends: {
      reservations: number;
      revenue: number;
      rating: number;
      customers: number;
    };
  };
  reservationTrends: Array<{
    date: string;
    reservations: number;
    cancellations: number;
    noShows: number;
  }>;
  revenueTrends: Array<{
    date: string;
    revenue: number;
    avgOrderValue: number;
  }>;
  timeSlotAnalysis: Array<{
    time: string;
    bookings: number;
    revenue: number;
  }>;
  customerSegments: Array<{
    segment: string;
    count: number;
    revenue: number;
  }>;
  tableUtilization: Array<{
    table: string;
    utilization: number;
    revenue: number;
  }>;
}

interface AdvancedAnalyticsDashboardProps {
  restaurantId: string;
}

export function AdvancedAnalyticsDashboard({ restaurantId }: AdvancedAnalyticsDashboardProps) {
  const [period, setPeriod] = useState('30d');
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalyticsData();
  }, [restaurantId, period]);

  const loadAnalyticsData = async () => {
    setLoading(true);
    try {
      // Simulate API call - replace with actual data fetching
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setData({
        overview: {
          totalReservations: 1247,
          totalRevenue: 45680,
          averageRating: 4.6,
          repeatCustomers: 342,
          trends: {
            reservations: 12.5,
            revenue: 8.3,
            rating: 0.2,
            customers: 15.7
          }
        },
        reservationTrends: [
          { date: '2024-01-01', reservations: 45, cancellations: 5, noShows: 2 },
          { date: '2024-01-02', reservations: 52, cancellations: 3, noShows: 1 },
          { date: '2024-01-03', reservations: 48, cancellations: 4, noShows: 3 },
          { date: '2024-01-04', reservations: 61, cancellations: 2, noShows: 1 },
          { date: '2024-01-05', reservations: 58, cancellations: 6, noShows: 2 },
          { date: '2024-01-06', reservations: 73, cancellations: 4, noShows: 3 },
          { date: '2024-01-07', reservations: 69, cancellations: 3, noShows: 2 }
        ],
        revenueTrends: [
          { date: '2024-01-01', revenue: 2340, avgOrderValue: 52 },
          { date: '2024-01-02', revenue: 2680, avgOrderValue: 51.5 },
          { date: '2024-01-03', revenue: 2420, avgOrderValue: 50.4 },
          { date: '2024-01-04', revenue: 3050, avgOrderValue: 50 },
          { date: '2024-01-05', revenue: 2890, avgOrderValue: 49.8 },
          { date: '2024-01-06', revenue: 3650, avgOrderValue: 50 },
          { date: '2024-01-07', revenue: 3450, avgOrderValue: 50 }
        ],
        timeSlotAnalysis: [
          { time: '11:00', bookings: 12, revenue: 480 },
          { time: '12:00', bookings: 25, revenue: 1250 },
          { time: '13:00', bookings: 18, revenue: 900 },
          { time: '17:00', bookings: 15, revenue: 750 },
          { time: '18:00', bookings: 32, revenue: 1920 },
          { time: '19:00', bookings: 45, revenue: 2700 },
          { time: '20:00', bookings: 38, revenue: 2280 },
          { time: '21:00', bookings: 22, revenue: 1320 }
        ],
        customerSegments: [
          { segment: 'New Customers', count: 186, revenue: 12400 },
          { segment: 'Returning Customers', count: 234, revenue: 18600 },
          { segment: 'VIP Customers', count: 45, revenue: 14680 }
        ],
        tableUtilization: [
          { table: 'Table 1-4', utilization: 85, revenue: 5200 },
          { table: 'Table 5-8', utilization: 92, revenue: 6800 },
          { table: 'Table 9-12', utilization: 78, revenue: 4600 },
          { table: 'Private Room', utilization: 65, revenue: 8900 }
        ]
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading analytics...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-8">
        <p>Failed to load analytics data</p>
        <Button onClick={loadAnalyticsData} className="mt-4">Retry</Button>
      </div>
    );
  }

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Advanced Analytics Dashboard</h2>
        <div className="flex items-center gap-4">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={loadAnalyticsData} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reservations</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.overview.totalReservations.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 inline mr-1 text-green-500" />
              +{data.overview.trends.reservations}% from last period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${data.overview.totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 inline mr-1 text-green-500" />
              +{data.overview.trends.revenue}% from last period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.overview.averageRating}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 inline mr-1 text-green-500" />
              +{data.overview.trends.rating} from last period
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Repeat Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.overview.repeatCustomers}</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3 inline mr-1 text-green-500" />
              +{data.overview.trends.customers}% from last period
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Tabs */}
      <Tabs defaultValue="reservations" className="space-y-4">
        <TabsList>
          <TabsTrigger value="reservations">Reservations</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="customers">Customers</TabsTrigger>
        </TabsList>

        <TabsContent value="reservations" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Reservation Trends</CardTitle>
                <CardDescription>Daily reservation patterns</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={data.reservationTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="reservations" stroke="#8884d8" strokeWidth={2} />
                    <Line type="monotone" dataKey="cancellations" stroke="#ff7300" strokeWidth={2} />
                    <Line type="monotone" dataKey="noShows" stroke="#ff0000" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Time Slot Analysis</CardTitle>
                <CardDescription>Peak hours and revenue by time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={data.timeSlotAnalysis}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="bookings" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Revenue Trends</CardTitle>
              <CardDescription>Daily revenue and average order value</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <AreaChart data={data.revenueTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="revenue" stackId="1" stroke="#8884d8" fill="#8884d8" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Table Utilization</CardTitle>
              <CardDescription>Efficiency by table section</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.tableUtilization}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="table" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="utilization" fill="#82ca9d" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Customer Segments</CardTitle>
              <CardDescription>Revenue by customer type</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={data.customerSegments}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ segment, percent }) => `${segment} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="revenue"
                  >
                    {data.customerSegments.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
