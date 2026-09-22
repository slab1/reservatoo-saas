import { useState, useMemo } from 'react';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { useParams, Link } from 'react-router-dom';
import { chefBookingApi } from '@/api/chefBooking';
import { ChefBooking } from '@/api/types';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { format, parseISO, isFuture } from 'date-fns';
import { toast } from 'sonner';
import { AlertCircle, ArrowLeft, Calendar, ChefHat, Clock, DollarSign, MapPin, User, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { isApiError } from '@/api/utils';
import { errorTracker } from '@/utils/error-tracking';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

export default function ChefBookingDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  
  const { data: bookingResponse, isLoading, refetch, isError, error: queryError } = useQuery({
    queryKey: ['chef-booking', id],
    queryFn: () => chefBookingApi.getById(id || ''),
    enabled: !!id,
  });

  const [isCancelling, setIsCancelling] = useState(false);

  const booking = bookingResponse as ChefBooking | undefined;

  // Correct upcoming detection: combine date + time — must be before any conditional return (rules-of-hooks)
  const isBookingUpcoming = useMemo(() => {
    if (!booking) return false;
    try {
      const dt = new Date(`${booking.booking_date}T${booking.booking_time || '00:00:00'}`);
      return isFuture(dt);
    } catch {
      return false;
    }
  }, [booking]);

  const canCancel = Boolean(booking && ['pending', 'confirmed'].includes(booking.status) && isBookingUpcoming);

  // Check if the response is an error
  if (bookingResponse && isApiError(bookingResponse)) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-10">
        <Alert variant="destructive" role="alert">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {bookingResponse.error || 'Failed to load booking details'}
          </AlertDescription>
        </Alert>
        <div className="mt-6 flex gap-3">
          <Button variant="outline" onClick={() => refetch()} className="min-h-11">Try again</Button>
          <Link to="/chef-bookings">
            <Button variant="ghost" className="min-h-11">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Bookings
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const handleCancelBooking = async () => {
    if (!booking?.id) return;
    
    try {
      setIsCancelling(true);
      const result = await chefBookingApi.updateStatus(booking.id, 'cancelled');
      if (isApiError(result)) {
        toast.error(result.error || 'Failed to cancel booking');
        return;
      }
      toast.success('Booking cancelled successfully');
      refetch();
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'chef_booking_cancel',
        bookingId: booking.id,
        userId: user?.id
      });
      toast.error('Failed to cancel booking');
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300';
      case 'confirmed': return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
      case 'completed': return 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300';
      case 'cancelled': return 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-300';
      default: return 'border-border bg-muted text-muted-foreground';
    }
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case 'paid': return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
      case 'pending': return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300';
      default: return 'border-border bg-muted text-muted-foreground';
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-10" aria-busy="true" aria-live="polite">
        <div className="mb-6">
          <Skeleton className="h-9 w-36" />
        </div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Skeleton className="h-8 w-48" />
          <div className="flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-6 md:col-span-2">
            <Card>
              <CardHeader>
                <Skeleton className="h-5 w-32" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Skeleton className="h-16 w-16 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton className="h-5 w-40" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <CardHeader><Skeleton className="h-5 w-32" /></CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
            <Skeleton className="h-28 w-full rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-10">
        <Alert variant="destructive" role="alert">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Failed to load booking</AlertTitle>
          <AlertDescription>
            {(queryError as Error)?.message || 'An unexpected error occurred.'}
          </AlertDescription>
        </Alert>
        <div className="mt-6 flex gap-3">
          <Button onClick={() => refetch()} className="min-h-11">Retry</Button>
          <Link to="/chef-bookings">
            <Button variant="outline" className="min-h-11">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Bookings
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-10">
        <Alert variant="destructive" role="alert">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Booking not found</AlertTitle>
          <AlertDescription>
            Booking details not found. It may have been removed or you don&apos;t have access.
          </AlertDescription>
        </Alert>
        <div className="mt-6">
          <Link to="/chef-bookings">
            <Button variant="outline" className="min-h-11">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Bookings
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 md:py-10">
      <div className="mb-6 flex items-center gap-2">
        <Link to="/chef-bookings">
          <Button variant="ghost" size="sm" className="min-h-9">
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Back to Bookings
          </Button>
        </Link>
      </div>
      
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Booking Details</h1>
        <div className="flex flex-wrap gap-2">
          <Badge 
            variant="outline" 
            className={`${getStatusBadge(booking.status)} capitalize text-sm`}
          >
            Status: {booking.status}
          </Badge>
          <Badge 
            variant="outline" 
            className={`${getPaymentBadge(booking.payment_status)} capitalize text-sm`}
          >
            Payment: {booking.payment_status}
          </Badge>
        </div>
      </div>
      
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="order-1 space-y-6 md:col-span-2">
          <Card className="shadow-subtle">
            <CardHeader>
              <CardTitle className="text-lg">Chef Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                {booking.image ? (
                  <OptimizedImage
                    src={booking.image} 
                    alt={booking.chef_name ?? 'Chef'} 
                    className="h-16 w-16 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary/10" aria-hidden="true">
                    <ChefHat className="h-8 w-8 text-primary" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-semibold">Chef {booking.chef_name}</h3>
                  <p className="truncate text-muted-foreground">{booking.specialty}</p>
                  <p className="mt-1 text-sm font-medium">${booking.hourly_rate}/hour</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="shadow-subtle">
            <CardHeader>
              <CardTitle className="text-lg">Booking Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Date</p>
                  <div className="flex items-center">
                    <Calendar className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span>{format(parseISO(booking.booking_date), 'EEEE, MMMM d, yyyy')}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Time &amp; Duration</p>
                  <div className="flex items-center">
                    <Clock className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span>{booking.booking_time} · {booking.duration} hours</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Guests</p>
                  <div className="flex items-center">
                    <Users className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span>{booking.guest_count} people</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Requested by</p>
                  <div className="flex items-center">
                    <User className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{user?.name || user?.email || 'User'}</span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-1 pt-2">
                <p className="text-sm font-medium text-muted-foreground">Location</p>
                <div className="flex items-start">
                  <MapPin className="mr-2 mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="break-words">{booking.location}</span>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-3">
                <div>
                  <p className="font-medium">Menu Description</p>
                  <p className="mt-1 text-sm text-muted-foreground">{booking.menu_description || 'No menu description provided.'}</p>
                </div>
                
                {booking.special_requests && (
                  <div>
                    <p className="font-medium">Special Requests</p>
                    <p className="mt-1 text-sm text-muted-foreground">{booking.special_requests}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="order-2 space-y-6">
          <Card className="shadow-subtle">
            <CardHeader>
              <CardTitle className="text-lg">Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Chef Services</span>
                <span className="font-medium">${booking.total_amount}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>Total Amount</span>
                <span className="flex items-center">
                  <DollarSign className="mr-0.5 h-4 w-4" aria-hidden="true" />
                  {booking.total_amount}
                </span>
              </div>
            </CardContent>
            {booking.payment_status === 'pending' && (
              <CardFooter className="flex-col gap-3">
                <Button className="min-h-11 w-full" disabled aria-disabled="true">
                  Pay Now — unavailable
                </Button>
                <p className="text-center text-xs text-muted-foreground">Payment will be enabled by your chef or admin after confirmation.</p>
              </CardFooter>
            )}
          </Card>
          
          {canCancel && (
            <Card className="shadow-subtle">
              <CardHeader>
                <CardTitle className="text-lg">Actions</CardTitle>
                <CardDescription>
                  Cancel if your plans changed. This cannot be undone.
                </CardDescription>
              </CardHeader>
              <CardFooter>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      className="min-h-11 w-full"
                      disabled={isCancelling}
                    >
                      {isCancelling ? 'Cancelling…' : 'Cancel Booking'}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will cancel your booking for Chef {booking.chef_name} on {format(parseISO(booking.booking_date), 'MMM d, yyyy')} at {booking.booking_time}. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="min-h-10">Keep booking</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleCancelBooking}
                        className="min-h-10 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        disabled={isCancelling}
                      >
                        Yes, cancel booking
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          )}
          
          {!isBookingUpcoming && booking.status !== 'cancelled' && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Booking is in the past</AlertTitle>
              <AlertDescription>
                This booking has already occurred and cannot be modified.
              </AlertDescription>
            </Alert>
          )}
          
          {booking.status === 'cancelled' && (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Booking Cancelled</AlertTitle>
              <AlertDescription>
                This booking has been cancelled and cannot be restored.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
}
