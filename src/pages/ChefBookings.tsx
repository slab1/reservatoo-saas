
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ChefHat, Calendar, Clock, MapPin, Users, CreditCard, Settings, ChevronRight, Search } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { chefBookingApi, ChefBooking } from '@/api/chefBooking';
import { format, parseISO } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Link } from 'react-router-dom';
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle, DialogTrigger
} from '@/components/ui/dialog';

export default function ChefBookings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [cancelId, setCancelId] = useState<string | null>(null);

  const {
    data: bookings,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['chef-bookings', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      return await chefBookingApi.getByUserId(user.id);
    },
    enabled: !!user?.id
  });

  useEffect(() => {
    if (error) {
      toast({
        title: 'Error',
        description: 'Failed to load your bookings. Please try again.',
        variant: 'destructive'
      });
    }
  }, [error, toast]);

  const filteredBookings = bookings?.filter(booking => {
    // Filter by search term
    const matchesSearch = 
      booking.chef_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.specialty?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.location.toLowerCase().includes(searchTerm.toLowerCase());

    // Filter by status
    const matchesFilter = 
      filter === 'all' ||
      (filter === 'upcoming' && 
        (booking.status === 'pending' || booking.status === 'confirmed') && 
        new Date(`${booking.booking_date}T${booking.booking_time}`) >= new Date()) ||
      (filter === 'past' && 
        (booking.status === 'completed' || 
        new Date(`${booking.booking_date}T${booking.booking_time}`) < new Date())) ||
      (filter === 'cancelled' && booking.status === 'cancelled');

    return matchesSearch && matchesFilter;
  });

  const handleCancel = async () => {
    if (!cancelId) return;

    try {
      await chefBookingApi.updateStatus(cancelId, 'cancelled');
      toast({
        title: 'Booking cancelled',
        description: 'Your booking has been successfully cancelled.',
      });
      refetch();
    } catch (err) {
      console.error('Error cancelling booking:', err);
      toast({
        title: 'Error',
        description: 'Failed to cancel your booking. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setCancelId(null);
    }
  };

  const getStatusColor = (status: string, date: string, time: string) => {
    const bookingDate = new Date(`${date}T${time}`);
    const now = new Date();

    if (status === 'cancelled') return 'bg-red-100 text-red-800';
    if (status === 'completed') return 'bg-gray-100 text-gray-800';
    if (status === 'confirmed' && bookingDate > now) return 'bg-green-100 text-green-800';
    if (status === 'pending') return 'bg-amber-100 text-amber-800';
    return 'bg-blue-100 text-blue-800';
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'refunded': return 'bg-purple-100 text-purple-800';
      default: return 'bg-amber-100 text-amber-800';
    }
  };

  const formatBookingDateTime = (date: string, time: string) => {
    try {
      const dateObj = parseISO(`${date}T${time}`);
      return format(dateObj, 'EEEE, MMMM d, yyyy - h:mm a');
    } catch (err) {
      return `${date} at ${time}`;
    }
  };

  const formatBookingStatus = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <div className="bg-card border rounded-xl p-6 max-w-md">
          <ChefHat className="h-12 w-12 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-center mb-2">Login Required</h2>
          <p className="text-muted-foreground text-center mb-4">
            Please log in to view your chef bookings
          </p>
          <Button className="w-full" asChild>
            <Link to="/login">Log In</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="relative bg-gradient-to-r from-primary to-primary-dark h-48 flex items-center">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-bold text-white mb-2">My Chef Bookings</h1>
            <p className="text-xl text-white/90">
              Manage your private chef appointments
            </p>
          </div>
        </div>
      </div>
      
      <div className="container mx-auto px-4 py-8">
        <div className="bg-card shadow-sm rounded-xl -mt-16 mb-8 p-4">
          <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by chef name, cuisine or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 w-full"
              />
            </div>
            
            <div>
              <Button variant="outline" asChild>
                <Link to="/chefs-warehouse">
                  <ChefHat className="mr-2 h-4 w-4" />
                  Find a Chef
                </Link>
              </Button>
            </div>
          </div>
        </div>
        
        <Tabs defaultValue="all" value={filter} onValueChange={setFilter} className="mb-8">
          <TabsList>
            <TabsTrigger value="all">All Bookings</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="past">Past</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-6">
            {renderBookingsList()}
          </TabsContent>
          
          <TabsContent value="upcoming" className="mt-6">
            {renderBookingsList()}
          </TabsContent>
          
          <TabsContent value="past" className="mt-6">
            {renderBookingsList()}
          </TabsContent>
          
          <TabsContent value="cancelled" className="mt-6">
            {renderBookingsList()}
          </TabsContent>
        </Tabs>
        
        {/* Cancellation Dialog */}
        <Dialog open={!!cancelId} onOpenChange={(open) => !open && setCancelId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancel Booking</DialogTitle>
              <DialogDescription>
                Are you sure you want to cancel this chef booking? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCancelId(null)}>
                Keep Booking
              </Button>
              <Button variant="destructive" onClick={handleCancel}>
                Cancel Booking
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );

  function renderBookingsList() {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <CardHeader>
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent className="pb-3">
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
              <CardFooter>
                <Skeleton className="h-10 w-full" />
              </CardFooter>
            </Card>
          ))}
        </div>
      );
    }
    
    if (!bookings || bookings.length === 0) {
      return (
        <div className="text-center py-16">
          <div className="bg-muted inline-flex rounded-full p-6 mb-4">
            <ChefHat className="h-10 w-10 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No bookings found</h3>
          <p className="text-muted-foreground mb-4">
            You haven't made any chef bookings yet
          </p>
          <Button asChild>
            <Link to="/chefs-warehouse">
              Find and Book a Chef
            </Link>
          </Button>
        </div>
      );
    }
    
    if (filteredBookings && filteredBookings.length === 0) {
      return (
        <div className="text-center py-16">
          <h3 className="text-xl font-semibold mb-2">No results found</h3>
          <p className="text-muted-foreground mb-4">
            Try changing your search filters
          </p>
          <Button variant="outline" onClick={() => {
            setSearchTerm('');
            setFilter('all');
          }}>
            Clear Filters
          </Button>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredBookings?.map((booking) => (
          <Card key={booking.id} className="overflow-hidden">
            <div className="relative aspect-[4/3] overflow-hidden">
              <img 
                src={booking.image || "https://placehold.co/600x400?text=No+Image"} 
                alt={booking.chef_name} 
                className="w-full h-full object-cover"
              />
              <div className="absolute top-0 right-0 p-2 flex gap-2">
                <Badge className={getStatusColor(booking.status, booking.booking_date, booking.booking_time)}>
                  {formatBookingStatus(booking.status)}
                </Badge>
                <Badge className={getPaymentStatusColor(booking.payment_status)}>
                  {formatBookingStatus(booking.payment_status)}
                </Badge>
              </div>
            </div>
            
            <CardHeader>
              <CardTitle className="flex justify-between items-start">
                <span>Chef {booking.chef_name}</span>
              </CardTitle>
              <CardDescription className="flex items-center">
                <ChefHat className="mr-1 h-4 w-4" />
                {booking.specialty} Cuisine
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-3">
              <div className="flex items-start">
                <Calendar className="h-4 w-4 mr-2 mt-1 text-muted-foreground" />
                <div>
                  {formatBookingDateTime(booking.booking_date, booking.booking_time)}
                  <div className="text-sm text-muted-foreground">
                    {booking.duration} hour{booking.duration !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>
              
              <div className="flex items-start">
                <Users className="h-4 w-4 mr-2 mt-1 text-muted-foreground" />
                <div>{booking.guest_count} guest{booking.guest_count !== 1 ? 's' : ''}</div>
              </div>
              
              <div className="flex items-start">
                <MapPin className="h-4 w-4 mr-2 mt-1 text-muted-foreground shrink-0" />
                <div className="line-clamp-1">{booking.location}</div>
              </div>
              
              <div className="flex items-start">
                <CreditCard className="h-4 w-4 mr-2 mt-1 text-muted-foreground" />
                <div>${booking.total_amount.toFixed(2)}</div>
              </div>
            </CardContent>
            
            <CardFooter className="flex gap-2">
              <Button variant="outline" className="flex-1" asChild>
                <Link to={`/chef-booking/${booking.id}`}>
                  Details
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              
              {(booking.status === 'pending' || booking.status === 'confirmed') && 
               new Date(`${booking.booking_date}T${booking.booking_time}`) > new Date() && (
                <Button 
                  variant="destructive" 
                  className="flex-1"
                  onClick={() => setCancelId(booking.id)}
                >
                  Cancel
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    );
  }
}
