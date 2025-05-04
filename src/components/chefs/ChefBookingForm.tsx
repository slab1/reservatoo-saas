
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, addDays } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { Chef, ChefBookingInput } from '@/api/types';
import { chefBookingApi } from '@/api/chefBooking';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ChefHat, Clock, MapPin, Users, Calendar as CalendarIcon } from 'lucide-react';
import { PaymentModal } from '@/components/payment/PaymentModal';

interface ChefBookingFormProps {
  chef: Chef;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const availableTimeSlots = [
  '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', 
  '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'
];

const durations = [
  { value: 2, label: '2 hours' },
  { value: 3, label: '3 hours' },
  { value: 4, label: '4 hours' },
  { value: 5, label: '5 hours' },
  { value: 6, label: '6 hours' },
  { value: 8, label: '8 hours (Full Day)' }
];

export function ChefBookingForm({ chef, onSuccess, onCancel }: ChefBookingFormProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Form state
  const [bookingDate, setBookingDate] = useState<Date | undefined>(addDays(new Date(), 1));
  const [bookingTime, setBookingTime] = useState<string>('18:00');
  const [duration, setDuration] = useState<number>(3);
  const [guestCount, setGuestCount] = useState<number>(4);
  const [location, setLocation] = useState<string>('');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [menuDescription, setMenuDescription] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [calculatedTotal, setCalculatedTotal] = useState<number>(0);
  const [bookingId, setBookingId] = useState<string | null>(null);
  
  // Calculate total amount when duration changes
  useEffect(() => {
    const total = chef.hourly_rate * duration;
    setCalculatedTotal(total);
  }, [chef.hourly_rate, duration]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to book a chef",
        variant: "destructive"
      });
      navigate('/login');
      return;
    }
    
    if (!bookingDate) {
      toast({
        title: "Missing information",
        description: "Please select a booking date",
        variant: "destructive"
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const formattedDate = format(bookingDate, 'yyyy-MM-dd');
      
      const bookingData: ChefBookingInput = {
        chef_id: chef.id,
        booking_date: formattedDate,
        booking_time: bookingTime,
        duration: duration,
        guest_count: guestCount,
        location: location,
        special_requests: specialRequests,
        menu_description: menuDescription
      };
      
      const result = await chefBookingApi.create(bookingData);
      
      if (result) {
        setBookingId(result.id);
        // Show payment modal
        setShowPaymentModal(true);
      } else {
        toast({
          title: "Error",
          description: "Failed to create booking. Please try again.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Error creating chef booking:", error);
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handlePaymentSuccess = () => {
    toast({
      title: "Success!",
      description: "Your booking has been confirmed.",
    });
    
    if (onSuccess) {
      onSuccess();
    } else {
      navigate('/chef-bookings');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex-1 space-y-4">
          <div className="space-y-1">
            <Label htmlFor="booking-date">Select Date</Label>
            <div className="border rounded-md p-2">
              <Calendar
                mode="single"
                selected={bookingDate}
                onSelect={setBookingDate}
                disabled={(date) => 
                  // Disable dates in the past
                  date < new Date() ||
                  // Check if date is in the chef's available dates, if they have any
                  (chef.available_dates && chef.available_dates.length > 0 
                    ? !chef.available_dates.includes(format(date, 'yyyy-MM-dd'))
                    : false)
                }
                className="w-full"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="booking-time">Select Time</Label>
              <Select value={bookingTime} onValueChange={setBookingTime}>
                <SelectTrigger id="booking-time">
                  <SelectValue placeholder="Select time" />
                </SelectTrigger>
                <SelectContent>
                  {availableTimeSlots.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-1">
              <Label htmlFor="duration">Duration</Label>
              <Select value={duration.toString()} onValueChange={(val) => setDuration(parseInt(val))}>
                <SelectTrigger id="duration">
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  {durations.map((d) => (
                    <SelectItem key={d.value} value={d.value.toString()}>
                      {d.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-1">
            <Label htmlFor="guest-count">Number of Guests</Label>
            <Input
              id="guest-count"
              type="number"
              min="1"
              value={guestCount}
              onChange={(e) => setGuestCount(parseInt(e.target.value) || 1)}
              placeholder="Enter number of guests"
              required
            />
          </div>
          
          <div className="space-y-1">
            <Label htmlFor="location">Location Address</Label>
            <Input
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Enter the full address where the chef will cook"
              required
            />
          </div>
        </div>
        
        <div className="flex-1 space-y-4">
          <div className="space-y-1">
            <Label htmlFor="menu-description">Menu Preferences</Label>
            <Textarea
              id="menu-description"
              value={menuDescription}
              onChange={(e) => setMenuDescription(e.target.value)}
              placeholder="Describe your menu preferences, dietary restrictions, etc."
              rows={3}
            />
          </div>
          
          <div className="space-y-1">
            <Label htmlFor="special-requests">Special Requests</Label>
            <Textarea
              id="special-requests"
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="Any special requests or additional information"
              rows={3}
            />
          </div>
          
          <Card className="mt-4">
            <CardHeader className="pb-3">
              <CardTitle>Booking Summary</CardTitle>
              <CardDescription>
                Chef {chef.name} - {chef.specialty} Cuisine
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Date:</span>
                </div>
                <span className="font-medium">{bookingDate ? format(bookingDate, 'EEEE, MMMM d, yyyy') : 'Not selected'}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <Clock className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Time:</span>
                </div>
                <span className="font-medium">{bookingTime}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  <Users className="mr-2 h-4 w-4 text-muted-foreground" />
                  <span>Guests:</span>
                </div>
                <span className="font-medium">{guestCount}</span>
              </div>
              
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Chef's hourly rate:</span>
                  <span>${chef.hourly_rate}/hour</span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Duration:</span>
                  <span>{duration} hours</span>
                </div>
                
                <div className="flex justify-between items-center font-semibold border-t pt-2 mt-2">
                  <span>Total:</span>
                  <span>${calculatedTotal.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      <CardFooter className="flex justify-end space-x-2 px-0">
        <Button 
          type="button" 
          variant="outline" 
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={isSubmitting || !location || !bookingDate}
        >
          {isSubmitting ? 'Processing...' : 'Book Chef'}
        </Button>
      </CardFooter>
      
      {showPaymentModal && bookingId && (
        <PaymentModal
          open={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          amount={calculatedTotal}
          reservationId={bookingId}
          restaurantName={`Chef ${chef.name}`}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </form>
  );
}
