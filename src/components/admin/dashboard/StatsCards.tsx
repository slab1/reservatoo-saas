import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Utensils, MapPin, CalendarDays, AlertTriangle, Clock } from 'lucide-react';
import { useAdminStats } from '@/hooks/use-admin-stats';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';

export const StatsCards: React.FC = () => {
  const { data: stats, isLoading, isError, error, refetch, isFetching } = useAdminStats();

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5" role="status" aria-live="polite" aria-label="Loading statistics">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="rounded-xl shadow-sm border bg-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <Skeleton className="h-4 w-24 bg-muted" />
              <Skeleton className="h-8 w-8 rounded-lg bg-muted" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-8 w-12 bg-muted" />
              <Skeleton className="h-3 w-28 bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="rounded-xl shadow-sm border-destructive/20 bg-card">
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex gap-3">
            <div className="h-10 w-10 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5 text-destructive" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-sm">Unable to load platform statistics</p>
              <p className="text-xs text-muted-foreground mt-1">
                {(error as Error)?.message || 'An unexpected error occurred while fetching stats.'}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="rounded-xl shrink-0">
            {isFetching ? 'Retrying…' : 'Retry'}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isEmpty = stats && stats.restaurants === 0 && stats.locations === 0 && stats.users === 0 && stats.reservations === 0 && (stats.pendingRestaurants ?? 0) === 0;

  if (isEmpty) {
    return (
      <Card className="rounded-xl shadow-sm border-dashed bg-muted/30">
        <CardContent className="p-10 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-background border flex items-center justify-center mb-3 shadow-sm">
            <Utensils className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          </div>
          <h3 className="font-semibold tracking-tight">No platform data yet</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
            Statistics will appear once restaurants, locations, and reservations are created. Start by adding your first restaurant.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
      <Card className="overflow-hidden rounded-xl shadow-sm border bg-card hover:shadow-md transition-shadow">
        <div className="h-1 bg-blue-500 w-full" aria-hidden="true" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Total Restaurants</CardTitle>
          <div className="p-2 bg-muted rounded-lg border">
            <Utensils className="h-5 w-5 text-blue-600" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight" aria-label={`${stats?.restaurants ?? 0} total restaurants`}>{stats?.restaurants ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Across all categories{typeof stats?.pendingRestaurants === 'number' ? ` · ${stats.pendingRestaurants} pending approval` : ''}
          </p>
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-xl shadow-sm border bg-card hover:shadow-md transition-shadow">
        <div className="h-1 bg-orange-500 w-full" aria-hidden="true" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Pending Approval</CardTitle>
          <div className="p-2 bg-muted rounded-lg border">
            <Clock className="h-5 w-5 text-orange-600" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight" aria-label={`${stats?.pendingRestaurants ?? 0} pending restaurants`}>{stats?.pendingRestaurants ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Restaurants awaiting review
          </p>
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-xl shadow-sm border bg-card hover:shadow-md transition-shadow">
        <div className="h-1 bg-emerald-500 w-full" aria-hidden="true" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Active Locations</CardTitle>
          <div className="p-2 bg-muted rounded-lg border">
            <MapPin className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight" aria-label={`${stats?.locations ?? 0} active locations`}>{stats?.locations ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Global network
          </p>
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-xl shadow-sm border bg-card hover:shadow-md transition-shadow">
        <div className="h-1 bg-amber-500 w-full" aria-hidden="true" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Pending Reservations</CardTitle>
          <div className="p-2 bg-muted rounded-lg border">
            <CalendarDays className="h-5 w-5 text-amber-600" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight" aria-label={`${stats?.reservations ?? 0} pending reservations`}>{stats?.reservations ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Awaiting confirmation
          </p>
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-xl shadow-sm border bg-card hover:shadow-md transition-shadow">
        <div className="h-1 bg-purple-500 w-full" aria-hidden="true" />
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Active Users</CardTitle>
          <div className="p-2 bg-muted rounded-lg border">
            <Users className="h-5 w-5 text-purple-600" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold tracking-tight" aria-label={`${stats?.users ?? 0} active users`}>{stats?.users ?? 0}</div>
          <p className="text-xs text-muted-foreground mt-1">
            Registered profiles
          </p>
        </CardContent>
      </Card>
    </div>
  );
};
