import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { chefBookingApi } from '@/api/chefBooking';
import { Chef } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CalendarDays, Clock, MapPin, Users, ChefHat, DollarSign, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useInputValidation } from '@/hooks/use-input-validation';
import { useInputSanitization } from '@/hooks/use-security';
import { OptimizedImage } from '@/components/ui/optimized-image';

interface ChefBookingFormProps {
  chef: Chef;
  onCancel: () => void;
  onSuccess: () => void;
}

export function ChefBookingForm({ chef, onCancel, onSuccess }: ChefBookingFormProps) {
  const { user } = useAuth();
  const { validateInput } = useInputValidation();
  const { sanitizeInput } = useInputSanitization();
  const [formData, setFormData] = useState({
    booking_date: '',
    booking_time: '',
    duration: 4,
    guest_count: 4,
    location: '',
    special_requests: '',
    menu_description: ''
  });

  const totalAmount = (chef.hourly_rate || 0) * formData.duration;

  const createBookingMutation = useMutation({
  mutationFn: async (bookingData: typeof formData) => {
    if (!user || !user.id) {
      throw new Error('User not authenticated');
    }
    
    return await chefBookingApi.createBooking({
      chef_id: chef.id,
      booking_date: bookingData.booking_date,
      booking_time: bookingData.booking_time,
      duration: bookingData.duration,
      guest_count: bookingData.guest_count,
      location: sanitizeInput(bookingData.location),
      special_requests: sanitizeInput(bookingData.special_requests),
      menu_description: sanitizeInput(bookingData.menu_description),
      total_amount: totalAmount,
      user_id: user.id
    });
  },
  onSuccess: () => {
    toast.success('Chef booking created successfully!');
    onSuccess();
  },
  onError: (error) => {
    console.error('Chef booking error:', error);
    toast.error('Failed to create booking: ' + (error as Error).message);
  }
});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast.error('Please log in to book a chef');
      return;
    }

    if (!formData.booking_date || !formData.booking_time || !formData.location) {
      toast.error('Please fill in all required fields');
      return;
    }

    const validationRules = {
      location: { required: true, minLength: 5, maxLength: 200, noScripts: true },
      special_requests: { maxLength: 1000, noScripts: true },
      menu_description: { maxLength: 1000, noScripts: true }
    };

    const locationValidation = validateInput(formData.location, validationRules.location);
    if (!locationValidation.isValid) {
      toast.error('Please enter a valid location address');
      return;
    }

    const bookingDateTime = new Date(`${formData.booking_date}T${formData.booking_time}`);
    if (bookingDateTime <= new Date()) {
      toast.error('Booking date and time must be in the future');
      return;
    }

    createBookingMutation.mutate(formData);
  };

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split('T')[0];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Chef Info — compact on mobile, card on desktop */}
      <Card className="shadow-subtle lg:col-span-1">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ChefHat className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            Chef Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 lg:flex-col lg:text-center">
            <OptimizedImage
              src={chef.image || '/placeholder.svg'}
              alt={`${chef.name} profile`}
              className="h-16 w-16 shrink-0 rounded-full object-cover lg:h-24 lg:w-24"
            />
            <div className="min-w-0 flex-1 lg:flex-none">
              <h3 className="truncate font-semibold leading-tight lg:text-lg">Chef {chef.name}</h3>
              <p className="truncate text-sm text-muted-foreground">{chef.specialty}</p>
              <p className="text-xs text-muted-foreground lg:text-sm">{chef.location}</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-3 lg:grid-cols-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Experience</span>
              <span className="text-sm font-semibold">{chef.years_experience} yrs</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Rate</span>
              <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">${chef.hourly_rate}/hr</span>
            </div>
          </div>

          {chef.signature_dishes && chef.signature_dishes.length > 0 && (
            <div>
              <h4 className="mb-1.5 text-sm font-medium">Signature Dishes</h4>
              <ul className="space-y-1">
                {chef.signature_dishes.slice(0, 3).map((dish, index) => (
                  <li key={index} className="truncate text-sm text-muted-foreground">• {dish}</li>
                ))}
              </ul>
            </div>
          )}

          {chef.bio && (
            <div>
              <h4 className="mb-1 text-sm font-medium">About</h4>
              <p className="line-clamp-4 text-sm leading-relaxed text-muted-foreground">{chef.bio}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Booking Form */}
      <Card className="shadow-subtle lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-lg">Book Chef {chef.name}</CardTitle>
          <CardDescription>
            Fill in the details for your chef booking. Duration and guest count affect the total.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {createBookingMutation.isError && (
            <Alert variant="destructive" className="mb-6" role="alert">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {(createBookingMutation.error as Error)?.message || 'Failed to create booking. Please try again.'}
              </AlertDescription>
            </Alert>
          )}
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="booking_date" className="flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  Booking Date <span aria-hidden="true" className="text-destructive">*</span>
                </Label>
                <Input
                  id="booking_date"
                  type="date"
                  min={minDate}
                  value={formData.booking_date}
                  onChange={(e) => handleInputChange('booking_date', e.target.value)}
                  required
                  aria-required="true"
                  className="min-h-11"
                />
              </div>
              
              <div className="space-y-1.5">
                <Label htmlFor="booking_time" className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  Start Time <span aria-hidden="true" className="text-destructive">*</span>
                </Label>
                <Input
                  id="booking_time"
                  type="time"
                  value={formData.booking_time}
                  onChange={(e) => handleInputChange('booking_time', e.target.value)}
                  required
                  aria-required="true"
                  className="min-h-11"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="duration" className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  Duration (hours)
                </Label>
                <Input
                  id="duration"
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={12}
                  value={formData.duration}
                  onChange={(e) => handleInputChange('duration', parseInt(e.target.value) || 4)}
                  required
                  aria-describedby="duration-help"
                  className="min-h-11"
                />
                <p id="duration-help" className="text-xs text-muted-foreground">2–12 hours</p>
              </div>
              
              <div className="space-y-1.5">
                <Label htmlFor="guest_count" className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  Number of Guests
                </Label>
                <Input
                  id="guest_count"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={50}
                  value={formData.guest_count}
                  onChange={(e) => handleInputChange('guest_count', parseInt(e.target.value) || 4)}
                  required
                  aria-describedby="guests-help"
                  className="min-h-11"
                />
                <p id="guests-help" className="text-xs text-muted-foreground">1–50 guests</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="location" className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                Event Location <span aria-hidden="true" className="text-destructive">*</span>
              </Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => handleInputChange('location', e.target.value)}
                placeholder="Enter the full address where the chef will cook"
                required
                aria-required="true"
                className="min-h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="menu_description">Menu Preferences</Label>
              <Textarea
                id="menu_description"
                value={formData.menu_description}
                onChange={(e) => handleInputChange('menu_description', e.target.value)}
                placeholder="Describe your preferred menu, dietary restrictions, cuisine style, etc."
                rows={3}
                aria-describedby="menu-help"
                className="resize-none"
              />
              <p id="menu-help" className="text-xs text-muted-foreground">Max 1000 characters</p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="special_requests">Special Requests</Label>
              <Textarea
                id="special_requests"
                value={formData.special_requests}
                onChange={(e) => handleInputChange('special_requests', e.target.value)}
                placeholder="Any special requirements, allergies, equipment needs, etc."
                rows={3}
                className="resize-none"
              />
            </div>

            {/* Cost Summary — token consistent */}
            <Card className="border bg-muted/50">
              <CardContent className="space-y-1 pt-6 text-sm">
                <div className="mb-2 flex items-center gap-2 font-medium">
                  <DollarSign className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  Cost Breakdown
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Hourly Rate</span>
                  <span className="font-medium">${chef.hourly_rate}/hr</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-medium">{formData.duration} hrs</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                  <span>Total</span>
                  <span>${totalAmount.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button type="button" variant="outline" onClick={onCancel} className="min-h-11 flex-1 sm:flex-none">
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createBookingMutation.isPending}
                isLoading={createBookingMutation.isPending}
                className="min-h-11 flex-1"
                aria-busy={createBookingMutation.isPending}
              >
                {createBookingMutation.isPending ? 'Creating Booking…' : 'Book Chef'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
