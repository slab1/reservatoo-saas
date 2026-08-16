/**
 * Create Special Event Page
 * Form for creating new special events
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Calendar, Clock, Users, DollarSign, MapPin, ArrowLeft } from 'lucide-react';
import { specialEventApi } from '@/api/specialEvent';
import { useAuth } from '@/hooks/use-auth';
import { SEO } from '@/components/seo/SEO';
import { toast } from 'sonner';

const specialEventSchema = z.object({
  name: z.string().min(2, { message: 'Event name must be at least 2 characters' }),
  description: z.string().min(10, { message: 'Description must be at least 10 characters' }).optional(),
  event_date: z.string().min(1, { message: 'Event date is required' }),
  start_time: z.string().min(1, { message: 'Start time is required' }),
  end_time: z.string().min(1, { message: 'End time is required' }),
  guest_count: z.number().min(1, { message: 'Guest count must be at least 1' }),
  event_type: z.string().min(1, { message: 'Event type is required' }),
  location_id: z.string().min(1, { message: 'Location is required' }),
  quote_estimate: z.number().min(0, { message: 'Quote must be a positive number' }).optional(),
  deposit_amount: z.number().min(0, { message: 'Deposit must be a positive number' }).optional(),
  special_requests: z.string().optional(),
});

type SpecialEventFormValues = z.infer<typeof specialEventSchema>;

export default function CreateSpecialEvent() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locations, setLocations] = useState<any[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);

  const form = useForm<SpecialEventFormValues>({
    resolver: zodResolver(specialEventSchema),
    defaultValues: {
      name: '',
      description: '',
      event_date: new Date().toISOString().split('T')[0],
      start_time: '19:00',
      end_time: '22:00',
      guest_count: 10,
      event_type: 'private_dining',
      location_id: '',
      quote_estimate: 0,
      deposit_amount: 0,
      special_requests: '',
    },
  });

  // Fetch user's restaurant locations
  useEffect(() => {
    const fetchLocations = async () => {
      if (!user?.is_owner) {
        setLoadingLocations(false);
        return;
      }

      try {
        // In a real implementation, this would fetch the user's restaurant locations
        // For now, we'll use mock data
        const mockLocations = [
          { id: 'loc_1', location_name: 'Main Dining Room', address: '123 Restaurant St', city: 'Foodie City' },
          { id: 'loc_2', location_name: 'Private Room', address: '123 Restaurant St', city: 'Foodie City' },
          { id: 'loc_3', location_name: 'Rooftop Terrace', address: '123 Restaurant St', city: 'Foodie City' },
        ];
        setLocations(mockLocations);
      } catch (error) {
        console.error('Error fetching locations:', error);
        toast.error('Failed to load locations');
      } finally {
        setLoadingLocations(false);
      }
    };

    fetchLocations();
  }, [user]);

  const onSubmit = async (data: SpecialEventFormValues) => {
    if (!user) {
      toast.error('You must be logged in to create a special event');
      return;
    }

    setIsSubmitting(true);

    try {
      const eventData = {
        name: data.name,
        description: data.description,
        event_date: data.event_date,
        start_time: data.start_time,
        end_time: data.end_time,
        guest_count: data.guest_count,
        event_type: data.event_type,
        restaurant_location_id: data.location_id,
        user_id: user.id,
        restaurant_id: 'res_1', // In real implementation, use user's restaurant ID
        status: 'pending',
        quote_estimate: data.quote_estimate,
        deposit_amount: data.deposit_amount,
        special_requests: data.special_requests,
        payment_status: data.deposit_amount && data.deposit_amount > 0 ? 'pending_deposit' : 'not_required',
      };

      const result = await specialEventApi.create(eventData as any);

      if (result) {
        toast.success('Special event created successfully!');
        navigate(`/special-events/${result.id}`);
      } else {
        toast.error('Failed to create special event');
      }
    } catch (error) {
      console.error('Error creating special event:', error);
      toast.error('Failed to create special event. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const eventTypes = [
    { value: 'private_dining', label: 'Private Dining' },
    { value: 'catering', label: 'Catering' },
    { value: 'wedding', label: 'Wedding Reception' },
    { value: 'corporate', label: 'Corporate Event' },
    { value: 'birthday', label: 'Birthday Party' },
    { value: 'anniversary', label: 'Anniversary' },
    { value: 'other', label: 'Other' },
  ];

  if (!user?.is_owner) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              Only restaurant owners can create special events
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <a href="/login">Log In as Owner</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SEO
        title="Create Special Event - Reservatoo"
        description="Create a new special event for your restaurant."
        canonical="/create-special-event"
      />

      {/* Header */}
      <div className="container mx-auto px-4 md:px-6 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Create Special Event</h1>
            <p className="text-muted-foreground">Set up a new private dining or catering event</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="container mx-auto px-4 md:px-6 pb-16">
        <Card>
          <CardHeader>
            <CardTitle>Event Details</CardTitle>
            <CardDescription>
              Fill out the form below to create a new special event
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Basic Information</h3>
                  
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., John's Birthday Celebration" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Describe the event, special requirements, etc."
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="event_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select event type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {eventTypes.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Date & Time */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Date & Time</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="event_date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Event Date</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="start_time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start Time</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="end_time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>End Time</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Location & Guests */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Location & Guests</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="location_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value} disabled={loadingLocations}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select location" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {locations.map((location) => (
                                <SelectItem key={location.id} value={location.id}>
                                  {location.location_name} - {location.city}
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
                          <FormLabel>Guest Count</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              placeholder="Number of guests"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Pricing */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Pricing</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="quote_estimate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Quote Estimate ($)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              placeholder="Estimated total"
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="deposit_amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Deposit Amount ($)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              placeholder="Deposit required"
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Special Requests */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Special Requests</h3>
                  
                  <FormField
                    control={form.control}
                    name="special_requests"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Special Requests</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Dietary restrictions, decorations, entertainment, etc."
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Submit */}
                <div className="flex gap-4 pt-6">
                  <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Creating...' : 'Create Special Event'}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

