
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { CalendarIcon, Clock, Users, MapPin, FileText, DollarSign } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { chefBookingApi } from '@/api/chefBooking';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Chef, ChefBookingInput } from '@/api/types';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';

// Define schema for form validation
const bookingFormSchema = z.object({
  booking_date: z.date({
    required_error: "Please select a date",
  }),
  booking_time: z.string().min(1, "Please select a time"),
  duration: z.coerce.number().min(1, "Please select duration"),
  guest_count: z.coerce.number().min(1, "Please enter number of guests").max(50, "Maximum 50 guests"),
  location: z.string().min(3, "Please enter valid location"),
  menu_description: z.string().min(10, "Please describe your menu requirements"),
  special_requests: z.string().optional(),
});

type BookingFormValues = z.infer<typeof bookingFormSchema>;

interface ChefBookingFormProps {
  chef: Chef;
  onCancel?: () => void;
  onSuccess?: () => void;
}

export function ChefBookingForm({ chef, onCancel, onSuccess }: ChefBookingFormProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      booking_date: undefined,
      booking_time: "",
      duration: 4,
      guest_count: 4,
      location: user?.address || "",
      menu_description: "",
      special_requests: "",
    },
  });

  const watchDuration = form.watch('duration');
  const watchGuestCount = form.watch('guest_count');
  
  // Calculate total cost based on chef's hourly rate, duration and guests
  const calculateTotalAmount = () => {
    const baseCost = chef.hourly_rate * (watchDuration || 0);
    const guestFee = ((watchGuestCount || 0) > 10) ? (watchGuestCount - 10) * 25 : 0;
    return baseCost + guestFee;
  };

  const onSubmit = async (data: BookingFormValues) => {
    if (!user) {
      toast.error("You must be logged in to book a chef");
      navigate('/login');
      return;
    }

    setIsLoading(true);
    try {
      const totalAmount = calculateTotalAmount();
      await chefBookingApi.createBooking({
        chef_id: chef.id,
        booking_date: format(data.booking_date, 'yyyy-MM-dd'), // Convert Date to string format
        booking_time: data.booking_time, // Ensure this is included as it's required
        duration: data.duration,
        guest_count: data.guest_count,
        location: data.location,
        menu_description: data.menu_description,
        special_requests: data.special_requests,
        total_amount: totalAmount
      });
      
      toast.success("Booking request submitted successfully!");
      if (onSuccess) {
        onSuccess();
      } else {
        navigate('/chef-bookings');
      }
    } catch (error) {
      console.error("Booking error:", error);
      toast.error("Failed to create booking. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 py-4">
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-2/3 space-y-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="booking_date"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {field.value ? format(field.value, "PPP") : "Select date"}
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            initialFocus
                            disabled={(date) => date < new Date()}
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="booking_time"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Time</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select time">
                              {field.value ? (
                                <div className="flex items-center">
                                  <Clock className="mr-2 h-4 w-4" />
                                  {field.value}
                                </div>
                              ) : (
                                "Select time"
                              )}
                            </SelectValue>
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Array.from({ length: 17 }, (_, i) => {
                            const hour = 8 + Math.floor(i/2);
                            const minute = i % 2 === 0 ? "00" : "30";
                            const time = `${hour}:${minute}`;
                            return (
                              <SelectItem key={time} value={time}>
                                {time}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="duration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (hours)</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select duration" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {[2, 3, 4, 5, 6, 8].map((hours) => (
                            <SelectItem key={hours} value={hours.toString()}>
                              {hours} hours
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="guest_count"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of Guests</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Users className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            type="number"
                            className="pl-10"
                            min={1}
                            max={50}
                            {...field}
                            onChange={(e) => field.onChange(e.target.valueAsNumber)}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input className="pl-10" {...field} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="menu_description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Menu Description</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <FileText className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Textarea
                          placeholder="Describe your preferred menu, dietary restrictions, cuisine style, etc."
                          className="min-h-24 pl-10"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="special_requests"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Special Requests (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Any additional information or special requests"
                        className="min-h-20"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Processing..." : "Book Chef"}
                </Button>
                {onCancel && (
                  <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </div>
        
        <div className="lg:w-1/3">
          <Card className="p-6">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full overflow-hidden bg-muted">
                  {chef.image ? (
                    <img src={chef.image} alt={chef.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-primary/10 text-primary text-xl font-semibold">
                      {chef.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{chef.name}</h3>
                  <p className="text-muted-foreground text-sm">{chef.specialty}</p>
                </div>
              </div>
              
              <div className="pt-4 border-t border-border space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Hourly Rate</span>
                  <span className="font-medium">${chef.hourly_rate}/hr</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-medium">{watchDuration || 0} hours</span>
                </div>
                {watchGuestCount > 10 && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Extra Guest Fee</span>
                    <span className="font-medium">${(watchGuestCount - 10) * 25}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span className="font-semibold">Total</span>
                  <span className="font-semibold text-lg flex items-center">
                    <DollarSign className="h-4 w-4 mr-1" />
                    {calculateTotalAmount()}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
