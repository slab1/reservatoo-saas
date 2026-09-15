
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, Menu, CreditCard, Star } from "lucide-react";

interface OverviewStats {
  reservations: number;
  menuItems: number;
  revenue: number;
  rating: number | null;
  pendingReservations?: number;
  totalLocations?: number;
}

interface OverviewCardsProps {
  stats: OverviewStats;
  isLoading?: boolean;
}

function StatSkeleton() {
  return (
    <Card aria-busy="true" aria-label="Loading statistics">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-4 rounded-full" />
      </CardHeader>
      <CardContent className="space-y-2">
        <Skeleton className="h-7 w-16" />
        <Skeleton className="h-3 w-28" />
      </CardContent>
    </Card>
  );
}

export const OverviewCards = ({ stats, isLoading }: OverviewCardsProps) => {
  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Loading overview statistics">
        <StatSkeleton />
        <StatSkeleton />
        <StatSkeleton />
        <StatSkeleton />
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="bg-card rounded-xl shadow-sm border transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Reservations</CardTitle>
          <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold" aria-live="polite">{stats.reservations}</div>
          <p className="text-xs text-muted-foreground min-h-[16px]">
            {stats.reservations === 0 ? "No reservations yet — share your link to get bookings" : `${stats.pendingReservations ?? 0} pending`}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-card rounded-xl shadow-sm border transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Menu Items</CardTitle>
          <Menu className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold" aria-live="polite">{stats.menuItems}</div>
          <p className="text-xs text-muted-foreground min-h-[16px]">
            {stats.menuItems === 0 ? "No menu items yet — add your first dish" : "Active items"}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-card rounded-xl shadow-sm border transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Revenue</CardTitle>
          <CreditCard className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold" aria-live="polite">${stats.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <p className="text-xs text-muted-foreground min-h-[16px]">
            {stats.revenue === 0 ? "No revenue yet" : "Total recorded revenue"}
          </p>
        </CardContent>
      </Card>

      <Card className="bg-card rounded-xl shadow-sm border transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-ring">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Rating</CardTitle>
          <Star className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold" aria-live="polite">
            {stats.rating !== null ? stats.rating.toFixed(1) : '—'}
          </div>
          <p className="text-xs text-muted-foreground min-h-[16px]">
            {stats.rating === null ? "No reviews yet" : "Average guest rating"}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
