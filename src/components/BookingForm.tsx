
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Calendar as CalendarIcon, Clock, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { Restaurant } from '@/lib/data';
import { useAuth } from '@/hooks/use-auth';
import { reservationApi } from '@/api/reservation';
import { tableApi } from '@/api/table';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

interface BookingFormProps {
  restaurant: Restaurant;
  className?: string;
}

export function BookingForm({ restaurant, className }: BookingFormProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [time, setTime] = useState('19:00');
  const [guests, setGuests] = useState('2');
  const [specialRequests, setSpecialRequests] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableTables, setAvailableTables] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  const availableTimes = [
    '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', 
    '20:00', '20:30', '21:00', '21:30'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!date) {
      toast.error('Please select a date');
      return;
    }

    if (!user) {
      toast.error('Please login to make a reservation');
      navigate('/login');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Create the reservation in the database
      const formattedDate = format(date, 'yyyy-MM-dd');
      
      const reservationData = {
        user_id: user.id,
        restaurant_location_id: restaurant.locations?.[0]?.id, // Assuming the first location
        table_id: selectedTable || undefined,
        reservation_date: formattedDate,
        reservation_time: time,
        party_size: parseInt(guests),
        special_requests: specialRequests,
        status: 'confirmed'
      };
      
      const reservation = await reservationApi.create(reservationData);
      
      toast.success('Booking confirmed!', {
        description: `Your table at ${restaurant.name} for ${guests} guests on ${format(date, 'EEEE, MMMM d')} at ${time} has been reserved.`,
      });
      
      navigate('/booking-confirmed');
    } catch (error: any) {
      console.error('Error creating reservation:', error);
      toast.error('Failed to create reservation', {
        description: error.message || 'Please try again later',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const checkAvailability = async () => {
    if (!date) {
      toast.error('Please select a date');
      return;
    }

    const formattedDate = format(date, 'yyyy-MM-dd');
    
    try {
      // Restaurant has locations, get available tables for the first location
      if (restaurant.locations && restaurant.locations.length > 0) {
        const locationId = restaurant.locations[0].id;
        const tables = await tableApi.getAvailable(locationId, formattedDate, time);
        
        // Filter tables by capacity
        const guestsCount = parseInt(guests);
        const suitableTables = tables.filter(table => table.capacity >= guestsCount);
        
        setAvailableTables(suitableTables);
        
        if (suitableTables.length === 0) {
          toast.error('No tables available for the selected time and party size');
        } else {
          // Select the first available table by default
          setSelectedTable(suitableTables[0].id);
          toast.success(`${suitableTables.length} tables available!`);
        }
      }
    } catch (error) {
      console.error('Error checking availability:', error);
      toast.error('Failed to check table availability');
    }
  };

  return (
    <div className={cn("rounded-xl border border-border bg-card p-6", className)}>
      <h3 className="text-lg font-semibold mb-4">Reserve a table</h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Date</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, 'EEEE, MMMM d, yyyy') : <span>Select date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                initialFocus
                disabled={(date) => date < new Date()}
                className="pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium">Time</label>
          <Select value={time} onValueChange={setTime}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select time">
                <div className="flex items-center">
                  <Clock className="mr-2 h-4 w-4" />
                  {time}
                </div>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {availableTimes.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium">Guests</label>
          <Select value={guests} onValueChange={setGuests}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Number of guests">
                <div className="flex items-center">
                  <Users className="mr-2 h-4 w-4" />
                  {guests} {parseInt(guests) === 1 ? 'person' : 'people'}
                </div>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                <SelectItem key={num} value={num.toString()}>
                  {num} {num === 1 ? 'person' : 'people'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="special-requests">Special requests</Label>
          <Textarea 
            id="special-requests" 
            placeholder="Any allergies, special occasions, or seating preferences?"
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            className="min-h-[80px]"
          />
        </div>

        {availableTables.length > 0 && (
          <div className="space-y-2">
            <label className="text-sm font-medium">Select a table</label>
            <Select value={selectedTable || ''} onValueChange={setSelectedTable}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a table" />
              </SelectTrigger>
              <SelectContent>
                {availableTables.map((table) => (
                  <SelectItem key={table.id} value={table.id}>
                    Table {table.table_number} (Seats {table.capacity})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        
        <div className="space-y-2">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={checkAvailability}
          >
            Check availability
          </Button>
        </div>
        
        <Button 
          type="submit" 
          className="w-full"
          disabled={isSubmitting || availableTables.length === 0}
        >
          {isSubmitting ? 'Processing...' : 'Complete reservation'}
        </Button>
        
        <p className="text-xs text-muted-foreground text-center">
          No credit card required. Free cancellation.
        </p>
      </form>
    </div>
  );
}
