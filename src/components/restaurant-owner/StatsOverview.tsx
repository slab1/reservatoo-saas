
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Utensils, CalendarDays, MapPin, Users, TrendingUp } from "lucide-react";

type StatsOverviewProps = {
  restaurantCount: number;
  locationCount: number;
  totalReservations: number;
  pendingReservations: number;
  // Could include more stats as needed
}

export function StatsOverview({
  restaurantCount,
  locationCount, 
  totalReservations,
  pendingReservations
}: StatsOverviewProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="border-l-4 border-l-blue-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Your Restaurants</CardTitle>
          <Utensils className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{restaurantCount}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Manage your restaurant portfolio
          </p>
        </CardContent>
      </Card>
      
      <Card className="border-l-4 border-l-amber-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Restaurant Locations</CardTitle>
          <MapPin className="h-4 w-4 text-amber-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{locationCount}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Across {restaurantCount} {restaurantCount === 1 ? 'restaurant' : 'restaurants'}
          </p>
        </CardContent>
      </Card>
      
      <Card className="border-l-4 border-l-green-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Reservations</CardTitle>
          <CalendarDays className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalReservations}</div>
          <p className="text-xs text-muted-foreground mt-1">
            <TrendingUp className="inline h-3 w-3 mr-1" />
            15% increase from last month
          </p>
        </CardContent>
      </Card>
      
      <Card className="border-l-4 border-l-purple-500">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pending Reservations</CardTitle>
          <Users className="h-4 w-4 text-purple-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{pendingReservations}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Waiting for confirmation
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
