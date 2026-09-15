/**
 * Create Special Event Page
 * DESIGN PASS: validation UX, skeleton loading, mobile collapse, a11y + token polish
 */
import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, ShieldAlert, Clock, CalendarCheck } from 'lucide-react';
import { specialEventApi } from '@/api/specialEvent';
import { useAuth } from '@/hooks/use-auth';
import { SEO } from '@/components/seo/SEO';
import { toast } from 'sonner';

const specialEventSchema = z.object({
  name: z.string().min(2, { message: 'Event name must be at least 2 characters' }).max(80, { message: 'Keep it under 80 characters' }),
  description: z.string().max(500, { message: 'Description must be under 500 characters' }).optional().or(z.literal('')),
  event_date: z.string().min(1, { message: 'Event date is required' }).refine((v) => {
    if (!v) return false;
    const selected = new Date(v + 'T00:00:00');
    const today = new Date(); today.setHours(0,0,0,0);
    return selected >= today;
  }, { message: 'Event date cannot be in the past' }),
  start_time: z.string().min(1, { message: 'Start time is required' }),
  end_time: z.string().min(1, { message: 'End time is required' }),
  guest_count: z.coerce.number().min(1, { message: 'At least 1 guest' }).max(500, { message: 'Maximum 500 guests' }),
  event_type: z.string().min(1, { message: 'Event type is required' }),
  location_id: z.string().min(1, { message: 'Location is required' }),
  quote_estimate: z.coerce.number().min(0, { message: 'Must be 0 or more' }).optional(),
  deposit_amount: z.coerce.number().min(0, { message: 'Must be 0 or more' }).optional(),
  special_requests: z.string().max(1000, { message: 'Keep special requests under 1000 characters' }).optional().or(z.literal('')),
}).superRefine((data, ctx) => {
  if (data.start_time && data.end_time && data.end_time <= data.start_time) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['end_time'], message: 'End time must be after start time' });
  }
  const quote = data.quote_estimate ?? 0;
  const deposit = data.deposit_amount ?? 0;
  if (deposit > 0 && quote > 0 && deposit > quote) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['deposit_amount'], message: 'Deposit cannot exceed quote estimate' });
  }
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

  useEffect(() => {
    const fetchLocations = async () => {
      if (!user?.is_owner) { setLoadingLocations(false); return; }
      try {
        // Mock — replace with restaurantApi.getLocations(user.restaurant_id) when available
        const mockLocations = [
          { id: 'loc_1', location_name: 'Main Dining Room', address: '123 Restaurant St', city: 'Foodie City' },
          { id: 'loc_2', location_name: 'Private Room', address: '123 Restaurant St', city: 'Foodie City' },
          { id: 'loc_3', location_name: 'Rooftop Terrace', address: '123 Restaurant St', city: 'Foodie City' },
        ];
        // Simulate network latency for skeleton visibility
        await new Promise(r => setTimeout(r, 300));
        setLocations(mockLocations);
      } catch (err) {
        console.error('Error fetching locations:', err);
        toast.error('Failed to load locations');
      } finally {
        setLoadingLocations(false);
      }
    };
    fetchLocations();
  }, [user]);

  const onSubmit = async (data: SpecialEventFormValues) => {
    if (!user) { toast.error('You must be logged in to create a special event'); return; }
    setIsSubmitting(true);
    try {
      const eventData = {
        name: data.name.trim(),
        description: data.description?.trim() || null,
        event_date: data.event_date,
        start_time: data.start_time,
        end_time: data.end_time,
        guest_count: data.guest_count,
        event_type: data.event_type,
        restaurant_location_id: data.location_id,
        user_id: user.id,
        restaurant_id: 'res_1',
        status: 'pending',
        quote_estimate: data.quote_estimate ?? 0,
        deposit_amount: data.deposit_amount ?? 0,
        special_requests: data.special_requests?.trim() || null,
        payment_status: data.deposit_amount && data.deposit_amount > 0 ? 'pending_deposit' : 'not_required',
      };
      const result = await specialEventApi.create(eventData as any);
      if (result?.id) {
        toast.success('Special event created!');
        navigate(`/special-events/${result.id}`);
      } else {
        toast.error('Failed to create special event. Please try again.');
      }
    } catch (err) {
      console.error('Error creating special event:', err);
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
      <div className="min-h-screen flex items-center justify-center px-4 py-12">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mb-2">
              <ShieldAlert className="h-6 w-6 text-amber-600" aria-hidden="true" />
            </div>
            <CardTitle>Owner access required</CardTitle>
            <CardDescription className="mt-1">
              Only restaurant owners can create special events. Log in with an owner account to continue.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button asChild className="w-full"><Link to="/login">Log in as owner</Link></Button>
            <Button asChild variant="outline" className="w-full"><Link to="/special-events">Back to events</Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SEO title="Create Special Event - Reservatoo" description="Create a new special event for your restaurant." canonical="/create-special-event" />

      <div className="container mx-auto px-4 md:px-6 py-6 md:py-8">
        <div className="flex items-center gap-3 md:gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate(-1)} aria-label="Go back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">Create Special Event</h1>
            <p className="text-sm text-muted-foreground">Set up a new private dining or catering event</p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 pb-16">
        <div className="max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CalendarCheck className="h-5 w-5 text-primary" /> Event details</CardTitle>
            <CardDescription>Fill out the form below. Fields marked with * are required.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8" noValidate>
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">Basic information</h3>

                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Event name *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., John’s Birthday Celebration" autoComplete="off" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Describe the event, theme, special requirements…" rows={3} maxLength={500} {...field} />
                      </FormControl>
                      <FormDescription className="text-xs">{(field.value?.length || 0)}/500 characters</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="event_type" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Event type *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger aria-label="Select event type">
                            <SelectValue placeholder="Select event type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {eventTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                {/* Date & Time — stack on mobile via grid-cols-1 */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground flex items-center gap-2"><Clock className="h-4 w-4" /> Date & time</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField control={form.control} name="event_date" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Event date *</FormLabel>
                        <FormControl>
                          <Input type="date" min={new Date().toISOString().split('T')[0]} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="start_time" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start time *</FormLabel>
                        <FormControl>
                          <Input type="time" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="end_time" render={({ field }) => (
                      <FormItem>
                        <FormLabel>End time *</FormLabel>
                        <FormControl>
                          <Input type="time" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                {/* Location & Guests */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">Location & guests</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="location_id" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location *</FormLabel>
                        {loadingLocations ? (
                          <Skeleton className="h-10 w-full rounded-md" aria-label="Loading locations" />
                        ) : (
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger aria-label="Select location">
                                <SelectValue placeholder={locations.length ? 'Select location' : 'No locations available'} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {locations.map((location) => (
                                <SelectItem key={location.id} value={location.id}>
                                  {location.location_name} — {location.city}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="guest_count" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Guest count *</FormLabel>
                        <FormControl>
                          <Input type="number" inputMode="numeric" min={1} max={500} placeholder="e.g., 40" {...field} />
                        </FormControl>
                        <FormDescription className="text-xs">1–500 guests</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                {/* Pricing */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">Pricing</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField control={form.control} name="quote_estimate" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quote estimate ($)</FormLabel>
                        <FormControl>
                          <Input type="number" inputMode="decimal" min={0} step="0.01" placeholder="e.g., 2500" {...field} />
                        </FormControl>
                        <FormDescription className="text-xs">Estimated total before deposit</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="deposit_amount" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Deposit amount ($)</FormLabel>
                        <FormControl>
                          <Input type="number" inputMode="decimal" min={0} step="0.01" placeholder="e.g., 500" {...field} />
                        </FormControl>
                        <FormDescription className="text-xs">Must not exceed quote estimate</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </div>

                {/* Special Requests */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground">Special requests</h3>
                  <FormField control={form.control} name="special_requests" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Special requests</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Dietary restrictions, decorations, entertainment, A/V needs…" rows={3} maxLength={1000} {...field} />
                      </FormControl>
                      <FormDescription className="text-xs">{(field.value?.length || 0)}/1000 characters</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                {/* Submit — stack on mobile, 44px tap targets */}
                <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                  <Button type="button" variant="outline" onClick={() => navigate(-1)} className="w-full sm:w-auto">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting || loadingLocations} isLoading={isSubmitting} className="w-full sm:w-auto sm:ml-auto">
                    {isSubmitting ? 'Creating…' : 'Create special event'}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
}
