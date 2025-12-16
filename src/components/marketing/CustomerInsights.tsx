
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { 
  Users, 
  TrendingUp, 
  Calendar,
  Star,
  MapPin,
  Clock,
  DollarSign
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export function CustomerInsights({ restaurantId }: { restaurantId: string }) {
  const { data: insights, isLoading } = useQuery({
    queryKey: ["customer-insights", restaurantId],
    queryFn: async () => {
      // Fetch customer data and analytics
      const [reservationsResult, reviewsResult, loyaltyResult] = await Promise.all([
        (supabase as any)
          .from("reservations")
          .select("*")
          .eq("restaurant_id", restaurantId),
        (supabase as any)
          .from("restaurant_reviews")
          .select("*")
          .eq("restaurant_id", restaurantId),
        (supabase as any)
          .from("loyalty_points")
          .select("*")
      ]);

      // Mock data for demonstration
      return {
        totalCustomers: 1247,
        newCustomers: 89,
        returningCustomers: 78,
        averageRating: 4.6,
        totalReviews: reviewsResult.data?.length || 0,
        reservations: reservationsResult.data || [],
        monthlyGrowth: 12.5,
        customerSegments: [
          { name: "Regular", value: 45, color: "#8884d8" },
          { name: "Occasional", value: 35, color: "#82ca9d" },
          { name: "New", value: 20, color: "#ffc658" },
        ],
        visitFrequency: [
          { month: "Jan", visits: 120 },
          { month: "Feb", visits: 135 },
          { month: "Mar", visits: 148 },
          { month: "Apr", visits: 162 },
          { month: "May", visits: 178 },
          { month: "Jun", visits: 195 },
        ],
        peakHours: [
          { hour: "11AM", customers: 25 },
          { hour: "12PM", customers: 45 },
          { hour: "1PM", customers: 38 },
          { hour: "6PM", customers: 52 },
          { hour: "7PM", customers: 48 },
          { hour: "8PM", customers: 35 },
        ],
      };
    },
  });

  if (isLoading) {
    return <div>Loading customer insights...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6" />
          Customer Insights
        </h2>
        <p className="text-muted-foreground">
          Understand your customers better with detailed analytics
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Customers</p>
                <p className="text-2xl font-bold">{insights?.totalCustomers}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">New This Month</p>
                <p className="text-2xl font-bold text-green-600">+{insights?.newCustomers}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Average Rating</p>
                <p className="text-2xl font-bold text-yellow-600">{insights?.averageRating}</p>
              </div>
              <Star className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Growth</p>
                <p className="text-2xl font-bold text-purple-600">+{insights?.monthlyGrowth}%</p>
              </div>
              <Calendar className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Customer Segments</CardTitle>
            <CardDescription>Distribution of customer types</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={insights?.customerSegments}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {insights?.customerSegments.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Visit Frequency</CardTitle>
            <CardDescription>Monthly customer visits</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={insights?.visitFrequency}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="visits" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Peak Hours Analysis</CardTitle>
          <CardDescription>Customer traffic throughout the day</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={insights?.peakHours}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="customers" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Customer Behavior Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Customer Preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span>Italian Cuisine</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: "75%" }}></div>
                  </div>
                  <span className="text-sm text-muted-foreground">75%</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span>Outdoor Seating</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-green-600 h-2 rounded-full" style={{ width: "62%" }}></div>
                  </div>
                  <span className="text-sm text-muted-foreground">62%</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span>Weekend Dining</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div className="bg-purple-600 h-2 rounded-full" style={{ width: "58%" }}></div>
                  </div>
                  <span className="text-sm text-muted-foreground">58%</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer Feedback Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-yellow-500" />
                  Service Quality
                </span>
                <span className="font-semibold">4.7/5</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-500" />
                  Food Quality
                </span>
                <span className="font-semibold">4.6/5</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-green-500" />
                  Ambiance
                </span>
                <span className="font-semibold">4.4/5</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-purple-500" />
                  Value for Money
                </span>
                <span className="font-semibold">4.3/5</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
