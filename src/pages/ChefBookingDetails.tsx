
import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  ChefHat, Calendar, Clock, MapPin, Users, CreditCard, 
  MessageSquare, ArrowLeft, CheckCircle, AlertCircle
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { chefBookingApi, ChefBooking } from '@/api/chefBooking';
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

export default function ChefBookingDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  
  const {
    data: booking,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['chef-booking', id],
    queryFn: async () => {
      if (!id) return null;
      return await chefBookingApi.getById(id);
    },
    enabled: !!id
  });
  
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center mb-6">
          <Button variant="ghost" className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <Skeleton className="h-8 w-64" />
        </div>
        
        <Card>
          <CardHeader>
            <Skeleton className="h-7 w-3/4 mb-2" />
            <Skeleton className="h-5 w-1/2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-full" />
              </div>
              <Skeleton className="h-64 rounded-md" />
            </div>
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (error || !booking) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <div className="bg-card border rounded-xl p-6 max-w-md">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-center mb-2">Booking Not Found</h2>
          <p className="text-muted-foreground text-center mb-4">
            We couldn't find the booking you're looking for.
          </p>
          <Button className="w-full" asChild>
            <Link to="/chef-bookings">View All Bookings</Link>
          </Button>
        </div>
      </div>
    );
  }
  
  const handleCancel = async () => {
    try {
      if (!id) return;
      
      await chefBookingApi.updateStatus(id, 'cancelled');
      
      toast({
        title: 'Booking cancelled',
        description: 'Your chef booking has been successfully cancelled.',
      });
      
      setShowCancelDialog(false);
      refetch();
    } catch (err) {
      console.error('Error cancelling booking:', err);
      toast({
        title: 'Error',
        description: 'Failed to cancel your booking. Please try again.',
        variant: 'destructive'
      });
    }
  };
  
  const formatDateTime = (date: string, time: string) => {
    try {
      const dateObj = parseISO(`${date}T${time}`);
      return format(dateObj, 'EEEE, MMMM d, yyyy - h:mm a');
    } catch (err) {
      return `${date} at ${time}`;
    }
  };
  
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-amber-100 text-amber-800';
    }
  };
  
  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'refunded': return 'bg-purple-100 text-purple-800';
      default: return 'bg-amber-100 text-amber-800';
    }
  };
  
  const formatStatus = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };
  
  const isPastBooking = () => {
    const bookingDate = new Date(`${booking.booking_date}T${booking.booking_time}`);
    return bookingDate < new Date();
  };
  
  const canCancel = () => {
    return (
      (booking.status === 'pending' || booking.status === 'confirmed') && 
      !isPastBooking()
    );
  };
  
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center mb-6">
        <Button variant="ghost" className="mr-2" onClick={() => navigate('/chef-bookings')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Bookings
        </Button>
        <h1 className="text-2xl font-bold">Booking Details</h1>
      </div>
      
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-2xl">Chef {booking.chef_name}</CardTitle>
              <CardDescription className="flex items-center mt-1">
                <ChefHat className="mr-2 h-4 w-4" />
                {booking.specialty} Cuisine
              </CardDescription>
            </div>
            
            <div className="flex flex-wrap gap-2">
              <Badge className={getStatusColor(booking.status)}>
                {formatStatus(booking.status)}
              </Badge>
              <Badge className={getPaymentStatusColor(booking.payment_status)}>
                {formatStatus(booking.payment_status)}
              </Badge>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-start">
                <Calendar className="h-5 w-5 mr-3 mt-0.5 text-primary" />
                <div>
                  <h3 className="font-medium">Date & Time</h3>
                  <p>{formatDateTime(booking.booking_date, booking.booking_time)}</p>
                  <p className="text-sm text-muted-foreground">
                    {booking.duration} hour{booking.duration !== 1 ? 's' : ''} duration
                  </p>
                </div>
              </div>
              
              <div className="flex items-start">
                <Users className="h-5 w-5 mr-3 mt-0.5 text-primary" />
                <div>
                  <h3 className="font-medium">Guests</h3>
                  <p>{booking.guest_count} guest{booking.guest_count !== 1 ? 's' : ''}</p>
                </div>
              </div>
              
              <div className="flex items-start">
                <MapPin className="h-5 w-5 mr-3 mt-0.5 text-primary" />
                <div>
                  <h3 className="font-medium">Location</h3>
                  <p>{booking.location}</p>
                </div>
              </div>
              
              <div className="flex items-start">
                <CreditCard className="h-5 w-5 mr-3 mt-0.5 text-primary" />
                <div>
                  <h3 className="font-medium">Payment</h3>
                  <p>${booking.total_amount.toFixed(2)}</p>
                  <p className="text-sm text-muted-foreground">
                    ${booking.hourly_rate?.toFixed(2)} per hour × {booking.duration} hours
                  </p>
                </div>
              </div>
            </div>
            
            <div className="relative aspect-[4/3] rounded-md overflow-hidden">
              <img 
                src={booking.image || "https://placehold.co/600x400?text=No+Image"} 
                alt={booking.chef_name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          
          <Tabs defaultValue="menu">
            <TabsList>
              <TabsTrigger value="menu">Menu Preferences</TabsTrigger>
              <TabsTrigger value="requests">Special Requests</TabsTrigger>
            </TabsList>
            <TabsContent value="menu" className="p-4 border rounded-md mt-2">
              {booking.menu_description ? (
                <div>
                  <h3 className="font-medium mb-2 flex items-center">
                    <ChefHat className="h-4 w-4 mr-2 text-primary" />
                    Menu Preferences
                  </h3>
                  <p>{booking.menu_description}</p>
                </div>
              ) : (
                <p className="text-muted-foreground">No menu preferences specified</p>
              )}
            </TabsContent>
            <TabsContent value="requests" className="p-4 border rounded-md mt-2">
              {booking.special_requests ? (
                <div>
                  <h3 className="font-medium mb-2 flex items-center">
                    <MessageSquare className="h-4 w-4 mr-2 text-primary" />
                    Special Requests
                  </h3>
                  <p>{booking.special_requests}</p>
                </div>
              ) : (
                <p className="text-muted-foreground">No special requests</p>
              )}
            </TabsContent>
          </Tabs>
          
          <div className="border-t pt-4">
            <h3 className="font-medium mb-2">Booking Status</h3>
            <div className="space-y-1">
              <div className="flex items-center">
                <CheckCircle className="h-4 w-4 mr-2 text-primary" />
                <span>Created on {format(parseISO(booking.created_at), 'MMMM d, yyyy')}</span>
              </div>
              
              {booking.status === 'confirmed' && (
                <div className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-primary" />
                  <span>Confirmed</span>
                </div>
              )}
              
              {booking.status === 'cancelled' && (
                <div className="flex items-center">
                  <AlertCircle className="h-4 w-4 mr-2 text-destructive" />
                  <span>Cancelled</span>
                </div>
              )}
              
              {booking.status === 'completed' && (
                <div className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2 text-primary" />
                  <span>Completed</span>
                </div>
              )}
            </div>
          </div>
        </CardContent>
        
        <CardFooter>
          <div className="flex flex-col sm:flex-row gap-2 w-full">
            {canCancel() && (
              <Button 
                variant="destructive" 
                className="sm:ml-auto"
                onClick={() => setShowCancelDialog(true)}
              >
                Cancel Booking
              </Button>
            )}
            
            <Button 
              variant="outline" 
              className="flex-1 sm:flex-none"
              onClick={() => navigate('/chef-bookings')}
            >
              Back to Bookings
            </Button>
          </div>
        </CardFooter>
      </Card>
      
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Booking</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel your booking with Chef {booking.chef_name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Please provide a reason for cancellation (optional):
            </p>
            <Textarea
              placeholder="Enter reason for cancellation..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
            />
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCancelDialog(false)}>
              Keep Booking
            </Button>
            <Button variant="destructive" onClick={handleCancel}>
              Confirm Cancellation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
