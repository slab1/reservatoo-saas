
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { CalendarIcon, Users, Cake, Music, Utensils } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import { PaymentModal } from '@/components/payment/PaymentModal';
import { supabase } from '@/integrations/supabase/client';

import { Restaurant } from '@/api/types';

interface SpecialEventBookingProps {
  restaurantId: string;
  restaurant?: Restaurant | null;
  className?: string;
}

interface EventDetail {
  icon: React.FC<{ className?: string }>;
  title: string;
  description: string;
}

const eventTypes = [
  { value: 'birthday', label: 'Birthday Celebration' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'corporate', label: 'Corporate Event' },
  { value: 'wedding', label: 'Wedding Reception' },
  { value: 'graduation', label: 'Graduation Party' },
  { value: 'holiday', label: 'Holiday Party' },
  { value: 'other', label: 'Other Special Occasion' },
];

export function SpecialEventBooking({ restaurantId, restaurant, className }: SpecialEventBookingProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [eventDate, setEventDate] = useState<Date>();
  const [eventTime, setEventTime] = useState<string>('');
  const [eventType, setEventType] = useState<string>('corporate');
  const [guestCount, setGuestCount] = useState<string>('15');
  const [locationId, setLocationId] = useState<string>('');
  
  // Set default location if restaurant is provided
  useEffect(() => {
    if (restaurant?.locations && restaurant.locations.length > 0 && !locationId) {
      setLocationId(restaurant.locations[0].id);
    }
  }, [restaurant, locationId]);
  
  // Dynamic time slots based on restaurant operating hours
  const timeSlots = useMemo(() => {
    if (!restaurant) return ['17:00', '18:00', '19:00', '20:00', '21:00'];
    
    let openingHours = restaurant.opening_hours;
    if (typeof openingHours === 'string') {
      try {
        openingHours = JSON.parse(openingHours);
      } catch (e) {
        console.error("Error parsing opening hours:", e);
        return ['17:00', '18:00', '19:00', '20:00', '21:00'];
      }
    }

    if (!openingHours || typeof openingHours !== 'object') {
      return ['17:00', '18:00', '19:00', '20:00', '21:00'];
    }

    // Use current day of week or default to Monday
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = eventDate ? dayNames[eventDate.getDay()] : 'monday';
    const hours = (openingHours as Record<string, any>)[dayName];

    if (!hours || hours.closed || !hours.open || !hours.close) {
      return ['17:00', '18:00', '19:00', '20:00', '21:00'];
    }

    const [openH, openM] = String(hours.open).split(':').map(Number);
    const [closeH, closeM] = String(hours.close).split(':').map(Number);

    const times = [];
    let currentH = openH;
    let currentM = openM;

    // Special events usually start on the hour or half-hour
    while (currentH < closeH || (currentH === closeH && currentM < closeM)) {
      const timeStr = `${currentH.toString().padStart(2, '0')}:${currentM.toString().padStart(2, '0')}`;
      times.push(timeStr);
      
      currentM += 60; // Special events usually start on the hour
      if (currentM >= 60) {
        currentH += Math.floor(currentM / 60);
        currentM %= 60;
      }
    }

    return times.length > 0 ? times : ['17:00', '18:00', '19:00', '20:00', '21:00'];
  }, [restaurant, eventDate]);

  // Ensure a valid time is selected when date or restaurant changes
  useEffect(() => {
    if (timeSlots.length > 0) {
      if (!eventTime || !timeSlots.includes(eventTime)) {
        setEventTime(timeSlots[0]);
      }
    } else {
      setEventTime('');
    }
  }, [timeSlots, eventTime]);

  const [contactName, setContactName] = useState<string>('');
  const [contactEmail, setContactEmail] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [eventDetails, setEventDetails] = useState<string>('');
  const [dietaryRequirements, setDietaryRequirements] = useState<string>('');
  const [specialServices, setSpecialServices] = useState<{
    privateSpace: boolean;
    customMenu: boolean;
    audioVisual: boolean;
    decorations: boolean;
    entertainment: boolean;
  }>({
    privateSpace: true,
    customMenu: false,
    audioVisual: false,
    decorations: false,
    entertainment: false,
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [depositAmount, setDepositAmount] = useState(100);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Restore state from sessionStorage
  useEffect(() => {
    const savedState = sessionStorage.getItem(`special_event_state_${restaurantId}`);
    if (savedState) {
      try {
        const state = JSON.parse(savedState);
        if (state.eventDate) setEventDate(new Date(state.eventDate));
        if (state.eventTime) setEventTime(state.eventTime);
        if (state.eventType) setEventType(state.eventType);
        if (state.guestCount) setGuestCount(state.guestCount);
        if (state.locationId) setLocationId(state.locationId);
        if (state.contactName) setContactName(state.contactName);
        if (state.contactEmail) setContactEmail(state.contactEmail);
        if (state.contactPhone) setContactPhone(state.contactPhone);
        if (state.eventDetails) setEventDetails(state.eventDetails);
        if (state.dietaryRequirements) setDietaryRequirements(state.dietaryRequirements);
        if (state.specialServices) setSpecialServices(state.specialServices);
        
        // Clear if user is now logged in
        if (user) {
          sessionStorage.removeItem(`special_event_state_${restaurantId}`);
        }
      } catch (e) {
        console.error("Error restoring special event state:", e);
      }
    }
  }, [restaurantId, user]);

  // Scale deposit based on restaurant price level
  useEffect(() => {
    if (restaurant) {
      let baseDeposit = 100;
      if (restaurant.price === '$') baseDeposit = 50;
      if (restaurant.price === '$$') baseDeposit = 100;
      if (restaurant.price === '$$$') baseDeposit = 250;
      if (restaurant.price === '$$$$') baseDeposit = 500;
      setDepositAmount(baseDeposit);
    }
  }, [restaurant]);
  const [quoteEstimate, setQuoteEstimate] = useState<number | null>(null);
  
  const calculateQuoteEstimate = useCallback(() => {
    if (!guestCount) return;
    
    // Determine base rate per person based on restaurant price level
    let perPersonRate = 45; // Default for $$
    if (restaurant?.price === '$') perPersonRate = 25;
    if (restaurant?.price === '$$$') perPersonRate = 75;
    if (restaurant?.price === '$$$$') perPersonRate = 120;
    
    let baseRate = parseInt(guestCount) * perPersonRate;
    
    // Additional costs based on event type
    if (eventType === 'wedding') baseRate *= 1.5;
    if (eventType === 'corporate') baseRate *= 1.2;
    
    // Additional services with rates scaled by restaurant level
    const scaleFactor = perPersonRate / 45;
    if (specialServices.privateSpace) baseRate += 250 * scaleFactor;
    if (specialServices.customMenu) baseRate += 300 * scaleFactor;
    if (specialServices.audioVisual) baseRate += 150 * scaleFactor;
    if (specialServices.decorations) baseRate += 200 * scaleFactor;
    if (specialServices.entertainment) baseRate += 350 * scaleFactor;
    
    setQuoteEstimate(Math.round(baseRate));
    
    // Deposit is 20% of estimated total
    setDepositAmount(Math.round(baseRate * 0.2));
  }, [guestCount, restaurant, eventType, specialServices]);

  useEffect(() => {
    // Auto-fill contact info if user is logged in
    if (user) {
      setContactName(user.name || '');
      setContactEmail(user.email || '');
    }
    
    // Calculate estimated quote based on selections
    calculateQuoteEstimate();
  }, [user, calculateQuoteEstimate]);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      // Save state to sessionStorage before redirecting
      const stateToSave = {
        eventDate: eventDate?.toISOString(),
        eventTime,
        eventType,
        guestCount,
        locationId,
        contactName,
        contactEmail,
        contactPhone,
        eventDetails,
        dietaryRequirements,
        specialServices,
      };
      sessionStorage.setItem(`special_event_state_${restaurantId}`, JSON.stringify(stateToSave));
      
      toast.error('Please login to book a special event');
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }
    
    if (!eventDate) {
      toast.error('Please select an event date');
      return;
    }
    
    if (!contactName || !contactEmail || !contactPhone) {
      toast.error('Please provide all contact information');
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      // Save preliminary event request to database
      const { data, error } = await supabase
        .from('special_events')
        .insert({
          restaurant_id: restaurantId,
          location_id: locationId || null,
          user_id: user.id,
          event_type: eventType,
          event_date: format(eventDate, 'yyyy-MM-dd'),
          event_time: eventTime,
          guest_count: parseInt(guestCount),
          contact_name: contactName,
          contact_email: contactEmail,
          contact_phone: contactPhone,
          event_details: eventDetails,
          dietary_requirements: dietaryRequirements,
          special_services: specialServices,
          deposit_amount: depositAmount,
          quote_estimate: quoteEstimate,
          status: 'pending',
          payment_status: 'unpaid'
        })
        .select()
        .single();

      if (error) throw error;
      
      // Show payment modal for the deposit
      setShowPaymentModal(true);
      
    } catch (error) {
      console.error('Error booking special event:', error);
      toast.error('Failed to submit special event request', {
        description: error instanceof Error ? error.message : 'Please try again or contact us directly',
      });
      setIsSubmitting(false);
    }
  };
  
  const handlePaymentCompleted = async () => {
    try {
      // Update payment status in database
      // We need the ID of the event we just created. 
      // For simplicity in this demo, we'll fetch the most recent pending event for this user and restaurant
      const { data, error } = await supabase
        .from('special_events')
        .select('id')
        .eq('user_id', user?.id)
        .eq('restaurant_id', restaurantId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (data) {
        await supabase
          .from('special_events')
          .update({ status: 'confirmed' })
          .eq('id', data.id);
      }

      toast.success('Special event request submitted!', {
        description: 'Your deposit has been received. Our events team will contact you within 24 hours to finalize details.',
      });
      
      navigate('/booking-confirmed');
    } catch (error) {
      console.error('Error updating payment status:', error);
      // Still show success since payment went through, but log the error
      toast.success('Special event request submitted!');
      navigate('/booking-confirmed');
    }
  };
  
  const eventDetailsContent: EventDetail[] = [
    {
      icon: Users,
      title: 'Group Accommodations',
      description: 'We can accommodate groups of 10-200 people with various seating arrangements.',
    },
    {
      icon: Cake,
      title: 'Custom Experiences',
      description: 'From birthdays to corporate events, we provide personalized service.',
    },
    {
      icon: Utensils,
      title: 'Special Menus',
      description: 'Our chefs can create custom menus tailored to your event.',
    },
    {
      icon: Music,
      title: 'Entertainment Options',
      description: 'Ask about our entertainment packages for your special occasion.',
    },
  ];
  
  return (
    <div className="grid md:grid-cols-5 gap-6">
      <div className="md:col-span-3">
        <Card className={cn(className)}>
          <CardHeader>
            <CardTitle className="text-2xl">Special Event Booking</CardTitle>
            <CardDescription>
              Reserve space for your private event or celebration
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <h3 className="text-lg font-medium">Event Details</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {restaurant?.locations && restaurant.locations.length > 1 && (
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="location">Restaurant Location</Label>
                      <Select value={locationId} onValueChange={setLocationId}>
                        <SelectTrigger id="location">
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                        <SelectContent>
                          {restaurant.locations.map((loc) => (
                            <SelectItem key={loc.id} value={loc.id}>
                              {typeof loc.address === 'string' ? loc.address : (loc.address as any)?.city || loc.id}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="event-type">Event Type</Label>
                    <Select value={eventType} onValueChange={setEventType}>
                      <SelectTrigger id="event-type">
                        <SelectValue placeholder="Select event type" />
                      </SelectTrigger>
                      <SelectContent>
                        {eventTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="guests">Number of Guests</Label>
                    <Select value={guestCount} onValueChange={setGuestCount}>
                      <SelectTrigger id="guests">
                        <SelectValue placeholder="Select guest count" />
                      </SelectTrigger>
                      <SelectContent>
                        {[10, 15, 20, 30, 40, 50, 60, 80, 100, 150, 200].map((count) => (
                          <SelectItem key={count} value={String(count)}>
                            {count} guests
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Event Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {eventDate ? format(eventDate, "PPP") : "Select date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={eventDate}
                          onSelect={setEventDate}
                          initialFocus
                          disabled={(date) => date < new Date()}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="time">Event Time</Label>
                    <Select value={eventTime} onValueChange={setEventTime}>
                      <SelectTrigger id="time">
                        <SelectValue placeholder="Select time" />
                      </SelectTrigger>
                      <SelectContent>
                        {timeSlots.map((time) => (
                          <SelectItem key={time} value={time}>{time}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Contact Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="contact-name">Contact Name</Label>
                    <Input 
                      id="contact-name" 
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Your name"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="contact-email">Email</Label>
                    <Input 
                      id="contact-email" 
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="Your email"
                      required
                    />
                  </div>
                  
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="contact-phone">Phone Number</Label>
                    <Input 
                      id="contact-phone" 
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Your phone number"
                      required
                    />
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Special Requirements</h3>
                
                <div className="space-y-2">
                  <Label htmlFor="event-details">Event Details</Label>
                  <Textarea
                    id="event-details"
                    value={eventDetails}
                    onChange={(e) => setEventDetails(e.target.value)}
                    placeholder="Please provide details about your event"
                    rows={3}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="dietary">Dietary Requirements</Label>
                  <Textarea
                    id="dietary"
                    value={dietaryRequirements}
                    onChange={(e) => setDietaryRequirements(e.target.value)}
                    placeholder="Any dietary restrictions or special meal requirements"
                    rows={2}
                  />
                </div>
                
                <div className="space-y-3">
                  <Label>Additional Services</Label>
                  
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="private-space" 
                        checked={specialServices.privateSpace}
                        onCheckedChange={(checked) => 
                          setSpecialServices({...specialServices, privateSpace: checked === true})
                        }
                      />
                      <Label htmlFor="private-space" className="cursor-pointer">Private dining space</Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="custom-menu" 
                        checked={specialServices.customMenu}
                        onCheckedChange={(checked) => 
                          setSpecialServices({...specialServices, customMenu: checked === true})
                        }
                      />
                      <Label htmlFor="custom-menu" className="cursor-pointer">Custom menu options</Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="av-equipment" 
                        checked={specialServices.audioVisual}
                        onCheckedChange={(checked) => 
                          setSpecialServices({...specialServices, audioVisual: checked === true})
                        }
                      />
                      <Label htmlFor="av-equipment" className="cursor-pointer">A/V equipment (projector, microphone)</Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="decorations" 
                        checked={specialServices.decorations}
                        onCheckedChange={(checked) => 
                          setSpecialServices({...specialServices, decorations: checked === true})
                        }
                      />
                      <Label htmlFor="decorations" className="cursor-pointer">Decoration services</Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="entertainment" 
                        checked={specialServices.entertainment}
                        onCheckedChange={(checked) => 
                          setSpecialServices({...specialServices, entertainment: checked === true})
                        }
                      />
                      <Label htmlFor="entertainment" className="cursor-pointer">Entertainment coordination</Label>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="pt-4">
                {quoteEstimate && (
                  <div className="mb-4 bg-muted/50 p-4 rounded-md">
                    <p className="text-sm font-medium">Estimated Event Total:</p>
                    <p className="text-2xl font-bold">${quoteEstimate.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Final pricing will be confirmed after consultation with our events team
                    </p>
                  </div>
                )}
                
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={isSubmitting || !eventDate}
                >
                  {isSubmitting ? 'Processing...' : 'Request Event Booking'}
                </Button>
                
                <p className="text-xs text-muted-foreground text-center mt-3">
                  A ${depositAmount} deposit will be required to secure your event date
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
      
      <div className="md:col-span-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Event Experience</CardTitle>
              <CardDescription>
                Our venue offers exceptional spaces for your special occasions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {eventDetailsContent.map((detail, index) => (
                <div key={index} className="flex">
                  <div className="mr-4 h-12 w-12 flex items-center justify-center rounded-full bg-primary/10 text-primary">
                    <detail.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="font-medium">{detail.title}</h4>
                    <p className="text-sm text-muted-foreground">
                      {detail.description}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Event Policies</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <span className="font-medium">Deposit:</span> A 20% deposit is required to secure your date.
              </p>
              <p>
                <span className="font-medium">Cancellation:</span> Full refund if canceled 14+ days before event.
                50% refund if canceled 7-13 days before. No refund within 7 days.
              </p>
              <p>
                <span className="font-medium">Final Headcount:</span> Must be confirmed 7 days prior to event.
              </p>
              <p>
                <span className="font-medium">Outside Food:</span> Outside food and beverages are not permitted
                except for celebration cakes with prior arrangement.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
      
      {showPaymentModal && (
        <PaymentModal
          open={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={handlePaymentCompleted}
          amount={depositAmount}
          restaurantName={restaurant?.name || "Special Event Booking"}
        />
      )}
    </div>
  );
}
