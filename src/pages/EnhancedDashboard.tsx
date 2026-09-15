
import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SmartRecommendations } from '@/components/recommendations/SmartRecommendations';
import { useAuth } from '@/hooks/use-auth';
import { reservationApi } from '@/api/reservation';
import { favoritesApi } from '@/api/favorites';
import { loyaltyApi } from '@/api/loyalty';
import { isApiError } from '@/api/utils';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, TrendingUp, Users, Star, Search, Utensils, Heart, Gift, ArrowRight, Clock, ChefHat, Store, Shield } from 'lucide-react';

export default function EnhancedDashboard() {
  const { user } = useAuth();
  const isOwner = !!user && ['restaurant_owner', 'restaurant_manager', 'system_admin', 'superadmin'].includes(user.role as string);

  const { data: reservationsData, isLoading: loadingReservations } = useQuery({
    queryKey: ['customer-reservations', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const data = await reservationApi.getByUserId(user.id);
      return isApiError(data) ? [] : data;
    },
    enabled: !!user?.id,
  });

  const { data: favoritesData, isLoading: loadingFavorites } = useQuery({
    queryKey: ['customer-favorites', user?.id],
    queryFn: () => favoritesApi.getUserFavorites(),
    enabled: !!user?.id,
  });

  const { data: loyaltyData, isLoading: loadingLoyalty } = useQuery({
    queryKey: ['customer-loyalty', user?.id],
    queryFn: () => user?.id ? loyaltyApi.getUserPoints(user.id) : null,
    enabled: !!user?.id,
  });

  const isLoadingStats = loadingReservations || loadingFavorites || loadingLoyalty;

  const now = new Date();
  const nextWeek = new Date();
  nextWeek.setDate(now.getDate() + 7);

  const upcomingCount = (reservationsData || []).filter(r => {
    const d = new Date(r.reservation_date);
    return d >= now && d <= nextWeek && !['cancelled', 'completed', 'no_show'].includes(r.status);
  }).length;

  const visitsThisYear = (reservationsData || []).filter(r => {
    const d = new Date(r.reservation_date);
    return d.getFullYear() === now.getFullYear() && ['completed', 'confirmed', 'seated'].includes(r.status);
  }).length;

  const quickStats = [
    {
      title: 'Upcoming',
      value: isLoadingStats ? '—' : String(upcomingCount),
      icon: CalendarDays,
      description: 'Next 7 days',
      color: 'text-blue-600',
      loading: loadingReservations,
    },
    {
      title: 'Favorites',
      value: isLoadingStats ? '—' : String(favoritesData?.length ?? 0),
      icon: Star,
      description: 'Saved places',
      color: 'text-red-500',
      loading: loadingFavorites,
    },
    {
      title: 'Visits',
      value: isLoadingStats ? '—' : String(visitsThisYear),
      icon: Users,
      description: 'This year',
      color: 'text-green-600',
      loading: loadingReservations,
    },
    {
      title: 'Points',
      value: isLoadingStats ? '—' : (loyaltyData?.points ?? 0).toLocaleString(),
      icon: TrendingUp,
      description: loyaltyData?.tier ? `${loyaltyData.tier} tier` : 'Redeem',
      color: 'text-amber-500',
      loading: loadingLoyalty,
    }
  ];

  const quickActions = [
    { title: 'Find Restaurants', description: 'Discover new dining spots', icon: Search, link: '/restaurants' },
    { title: 'Book a Chef', description: 'Private dining experience', icon: ChefHat, link: '/chefs' },
    { title: 'My Favorites', description: 'Your saved places', icon: Heart, link: '/favorites' },
    { title: 'Loyalty Rewards', description: 'Redeem points', icon: Gift, link: '/loyalty' },
  ];

  return (
    <div className="container mx-auto py-10 px-4 bg-background">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs font-medium gap-1.5">
              <Shield className="h-3 w-3" aria-hidden="true" /> Customer Dashboard
            </Badge>
            <span className="text-xs text-muted-foreground">For diners — track bookings, favorites &amp; rewards. Restaurant owners, use <Link to="/restaurant-owner" className="underline underline-offset-4 hover:text-primary">Owner Dashboard</Link>.</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {user?.name || (user?.email ? user.email.split('@')[0] : 'Guest') || 'Guest'}!
          </h1>
          <p className="text-muted-foreground mt-1">
            Here&apos;s what&apos;s happening with your dining experience today.
          </p>
          {isOwner && (
            <Card className="rounded-xl shadow-sm border bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/60 dark:border-amber-800/30">
              <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm">
                  <Store className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  <span className="font-medium">You have owner access</span>
                  <span className="text-muted-foreground hidden sm:inline">— manage menus, reservations &amp; staff in the Owner Dashboard.</span>
                </div>
                <Button asChild size="sm" variant="outline" className="rounded-xl bg-background">
                  <Link to="/restaurant-owner">Go to Owner Dashboard <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" /></Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Quick Stats — real data via React Query (Customer Dashboard) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {quickStats.map((stat, index) => (
            <Card key={index} className="rounded-xl shadow-sm border bg-card hover:shadow-md transition-shadow focus-within:ring-2 focus-within:ring-ring">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color || 'text-muted-foreground'}`} aria-hidden="true" />
              </CardHeader>
              <CardContent>
                {stat.loading ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  <div className="text-2xl font-bold" aria-live="polite">{stat.value}</div>
                )}
                <p className="text-xs text-muted-foreground">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Smart Recommendations */}
        <SmartRecommendations userId={user?.id} />

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="rounded-xl shadow-sm border bg-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Reservations</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/reservations" className="text-primary" aria-label="View all reservations">
                  View all <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {loadingReservations ? (
                <div className="space-y-3" role="status" aria-label="Loading reservations">
                  {[1,2].map(i => (
                    <div key={i} className="flex items-center gap-3 p-3 border rounded-xl">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-24" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : !reservationsData || reservationsData.length === 0 ? (
                <div className="text-center py-8 border-2 border-dashed rounded-xl bg-muted/20">
                  <CalendarDays className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" aria-hidden="true" />
                  <p className="text-sm font-medium text-muted-foreground">No reservations yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Your upcoming bookings will appear here.</p>
                  <Button asChild size="sm" className="mt-4">
                    <Link to="/restaurants">Discover restaurants</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {reservationsData.slice(0, 2).map((res) => (
                    <Link key={res.id} to={`/reservation/${res.id}`} className="flex items-center justify-between p-3 border rounded-xl hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring bg-background">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Utensils className="h-5 w-5 text-primary" aria-hidden="true" />
                        </div>
                        <div>
                          <h4 className="font-medium text-sm line-clamp-1">{res.restaurant?.name || 'Restaurant'}</h4>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" aria-hidden="true" /> {res.reservation_date}, {res.reservation_time}
                          </div>
                        </div>
                      </div>
                      <span className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${
                        res.status === 'confirmed' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
                        res.status === 'pending' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' :
                        res.status === 'cancelled' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' :
                        'bg-muted text-muted-foreground'
                      }`}>{res.status}</span>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-xl shadow-sm border bg-card">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((action, index) => (
                  <Link 
                    key={index} 
                    to={action.link}
                    className="p-3 border rounded-xl bg-background hover:bg-muted transition-colors text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <action.icon className="h-5 w-5 text-primary mb-2 group-hover:scale-110 transition-transform" aria-hidden="true" />
                    <h4 className="font-medium text-sm">{action.title}</h4>
                    <p className="text-xs text-muted-foreground">{action.description}</p>
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
