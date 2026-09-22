import { useEffect, useState, useMemo, useCallback } from 'react';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { Link } from 'react-router-dom';
import { chefBookingApi } from '@/api/chefBooking';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChefBooking } from '@/api/types';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import { CalendarIcon, ChefHat, Clock, MapPin, Users, AlertCircle } from 'lucide-react';
import { isApiError } from '@/api/utils';
import { errorTracker } from '@/utils/error-tracking';
import { EmptyState } from '@/components/chefs/EmptyState';
import { ChefBookingCardSkeleton } from '@/components/chefs/ChefSkeletons';

type TabValue = 'all' | 'upcoming' | 'past' | 'cancelled';

export default function ChefBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<ChefBooking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabValue>('all');
  
  const fetchBookings = useCallback(async () => {
    if (!user?.id) return;
    
    try {
      setIsLoading(true);
      setFetchError(null);
      const data = await chefBookingApi.getByUserId(user.id);
      
      if (isApiError(data)) {
        const msg = data.error || 'Failed to load your bookings';
        setFetchError(msg);
        toast.error(msg);
        setBookings([]);
        return;
      }
      
      setBookings(data);
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'chef_bookings_fetch',
        userId: user.id
      });
      const msg = 'Failed to load your bookings. Please try again.';
      setFetchError(msg);
      toast.error(msg);
      setBookings([]);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);
  
  const filteredBookings = useMemo(() => bookings.filter(booking => {
    const bookingDateTime = new Date(`${booking.booking_date}T${booking.booking_time || '00:00:00'}`);
    const now = new Date();

    if (activeTab === 'all') return true;
    if (activeTab === 'upcoming') {
      return ['pending', 'confirmed'].includes(booking.status) && bookingDateTime >= now;
    }
    if (activeTab === 'past') {
      return booking.status === 'completed' || (booking.status !== 'cancelled' && bookingDateTime < now);
    }
    if (activeTab === 'cancelled') return booking.status === 'cancelled';
    return true;
  }).sort((a, b) => {
    const dateA = new Date(`${a.booking_date}T${a.booking_time || '00:00:00'}`);
    const dateB = new Date(`${b.booking_date}T${b.booking_time || '00:00:00'}`);
    return activeTab === 'past' ? dateB.getTime() - dateA.getTime() : dateA.getTime() - dateB.getTime();
  }), [bookings, activeTab]);

  const counts = useMemo(() => {
    const now = new Date();
    return {
      all: bookings.length,
      upcoming: bookings.filter(b => ['pending','confirmed'].includes(b.status) && new Date(`${b.booking_date}T${b.booking_time||'00:00:00'}`) >= now).length,
      past: bookings.filter(b => b.status==='completed' || (b.status!=='cancelled' && new Date(`${b.booking_date}T${b.booking_time||'00:00:00'}`) < now)).length,
      cancelled: bookings.filter(b => b.status==='cancelled').length,
    };
  }, [bookings]);
  
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300';
      case 'confirmed': return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
      case 'completed': return 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300';
      case 'cancelled': return 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300';
      default: return 'border-border bg-muted text-muted-foreground';
    }
  };
  
  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 md:py-10">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Chef Bookings</h1>
          <p className="mt-1 text-muted-foreground">Manage your private chef bookings</p>
        </div>
        <Link to="/chefs-warehouse" className="self-start md:self-auto">
          <Button className="min-h-11">
            <ChefHat className="mr-2 h-4 w-4" aria-hidden="true" />
            Find a Chef
          </Button>
        </Link>
      </div>
      
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabValue)}>
        <div className="-mx-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
          <TabsList className="inline-flex h-auto w-full justify-start gap-1 bg-muted p-1 md:w-auto">
            <TabsTrigger value="all" className="shrink-0 gap-2 data-[state=active]:shadow-sm">
              All <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">{counts.all}</Badge>
            </TabsTrigger>
            <TabsTrigger value="upcoming" className="shrink-0 gap-2">
              Upcoming <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">{counts.upcoming}</Badge>
            </TabsTrigger>
            <TabsTrigger value="past" className="shrink-0">Past</TabsTrigger>
            <TabsTrigger value="cancelled" className="shrink-0">Cancelled</TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value={activeTab} className="mt-6">
          {isLoading ? (
            <div className="space-y-4" aria-busy="true" aria-live="polite">
              {[1, 2, 3].map((_, i) => (
                <ChefBookingCardSkeleton key={i} />
              ))}
            </div>
          ) : fetchError ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Unable to load bookings</AlertTitle>
              <AlertDescription className="mt-2 flex flex-col gap-3">
                <span>{fetchError}</span>
                <Button variant="outline" size="sm" onClick={fetchBookings} className="w-fit min-h-9 border-destructive/30">
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          ) : filteredBookings.length === 0 ? (
            <EmptyState
              variant="no-bookings"
              title={activeTab === 'all' ? 'No bookings yet' : `No ${activeTab} bookings`}
              description={
                activeTab === 'all'
                  ? 'You haven’t booked a private chef yet. Browse our Chef’s Warehouse to find the perfect chef for your next event.'
                  : activeTab === 'upcoming'
                    ? 'No upcoming chef bookings. Your confirmed and pending bookings will appear here.'
                    : activeTab === 'past'
                      ? 'No past bookings found. Completed experiences will be listed here.'
                      : 'No cancelled bookings. You’re all set.'
              }
              actionLabel="Find a Chef"
              onAction={() => { window.location.href = '/chefs-warehouse'; }}
            />
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
                {filteredBookings.length} {filteredBookings.length === 1 ? 'booking' : 'bookings'} {activeTab !== 'all' && `· ${activeTab}`}
              </p>
              {filteredBookings.map((booking) => {
                const bookingDate = parseISO(booking.booking_date);
                return (
                  <Card key={booking.id} className="overflow-hidden shadow-subtle transition-shadow hover:shadow-card">
                    <CardContent className="p-5 md:p-6">
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            {booking.image ? (
                              <OptimizedImage
                                src={booking.image} 
                                alt={booking.chef_name ?? 'Chef'} 
                                className="h-12 w-12 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10" aria-hidden="true">
                                <ChefHat className="h-6 w-6 text-primary" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <h3 className="truncate font-medium leading-tight">Chef {booking.chef_name}</h3>
                              <p className="truncate text-sm text-muted-foreground">{booking.specialty}</p>
                            </div>
                          </div>
                          <Badge 
                            variant="outline" 
                            className={`${getStatusBadge(booking.status)} shrink-0 capitalize`}
                          >
                            {booking.status}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-y-3 gap-x-6 text-sm md:grid-cols-3">
                          <div className="flex items-center">
                            <CalendarIcon className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <span>{format(bookingDate, 'EEE, MMM d, yyyy')}</span>
                          </div>
                          <div className="flex items-center">
                            <Clock className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <span>{booking.booking_time} · {booking.duration} hrs</span>
                          </div>
                          <div className="flex items-center">
                            <Users className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <span>{booking.guest_count} guests</span>
                          </div>
                          <div className="flex items-center md:col-span-2">
                            <MapPin className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <span className="truncate">{booking.location}</span>
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                          <div className="font-semibold">
                            Total: ${booking.total_amount}
                          </div>
                          <Link to={`/chef-booking/${booking.id}`} className="w-full sm:w-auto">
                            <Button variant="outline" className="min-h-10 w-full sm:w-auto">View Details</Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
