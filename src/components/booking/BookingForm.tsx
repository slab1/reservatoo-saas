
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Restaurant, Table, RestaurantLocation } from '@/api/types';
import { useAuth } from '@/hooks/use-auth';
import { reservationApi } from '@/api/reservation';
import { tableApi } from '@/api/table';
import { PaymentModal } from '@/components/payment/PaymentModal';

// Import our components
import { DateSelector } from './DateSelector';
import { TimeSelector } from './TimeSelector';
import { GuestSelector } from './GuestSelector';
import { SpecialRequestsField } from './SpecialRequestsField';
import { TableSelector } from './TableSelector';

interface BookingFormProps {
  restaurant: Restaurant;
  className?: string;
}

const availableTimes = [
  '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', 
  '20:00', '20:30', '21:00', '21:30'
];

export function BookingForm({ restaurant, className }: BookingFormProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [time, setTime] = useState<string>('19:00');
  const [guests, setGuests] = useState<string>('2');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [availableTables, setAvailableTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState(10); // $10 default deposit
  const [reservationId, setReservationId] = useState<string | null>(null);

  const checkAvailability = useCallback(async () => {
    if (!date) {
      toast.error('Please select a date');
      return;
    }

    const formattedDate = format(date, 'yyyy-MM-dd');
    
    try {
      if (restaurant.locations && restaurant.locations.length > 0) {
        const locationId = restaurant.locations[0].id;
        const tables = await tableApi.getAvailableTables(locationId, formattedDate, time, parseInt(guests));
        
        const guestsCount = parseInt(guests);
        const suitableTables = tables.filter(table => table.capacity >= guestsCount);
        
        setAvailableTables(suitableTables);
        
        if (suitableTables.length === 0) {
          toast.error('No tables available for the selected time and party size');
        } else {
          setSelectedTable(suitableTables[0].id);
          toast.success(`${suitableTables.length} tables available!`);
        }
      }
    } catch (error) {
      console.error('Error checking availability:', error);
      toast.error('Failed to check table availability');
    }
  }, [date, time, guests, restaurant.locations]);

  useEffect(() => {
    if (date && time && guests) {
      checkAvailability();
    }
  }, [date, time, guests, checkAvailability]);

  const handleInitiateBooking = async (e: React.FormEvent) => {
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
    
    try {
      const formattedDate = format(date, 'yyyy-MM-dd');
      const reservationData = {
        user_id: user.id,
        restaurant_location_id: restaurant.locations?.[0]?.id,
        table_id: selectedTable || undefined,
        reservation_date: formattedDate,
        reservation_time: time,
        party_size: parseInt(guests),
        special_requests: specialRequests,
        status: 'pending' // Changed from 'confirmed' to 'pending'
      };
      
      // Create reservation with 'pending' status
      const newReservation = await reservationApi.create(reservationData);
      setReservationId(newReservation.id);
      
      // Calculate deposit amount based on party size
      const calculatedDeposit = Math.max(parseInt(guests) * 5, 10);
      setDepositAmount(calculatedDeposit);
      
      // Show payment modal
      setShowPaymentModal(true);
      
    } catch (error) {
      console.error('Error creating reservation:', error);
      toast.error('Failed to create reservation', {
        description: (error instanceof Error ? error.message : 'Please try again later'),
      });
    }
  };

  const handlePaymentCompleted = () => {
    toast.success('Booking request submitted!', {
      description: `Your table request at ${restaurant.name} for ${guests} guests on ${format(date!, 'EEEE, MMMM d')} at ${time} is pending confirmation.`,
    });
    
    navigate('/booking-confirmed');
  };

  return (
    <div className={cn("rounded-xl border border-border bg-card p-6", className)}>
      <div className="mb-6">
        <h3 className="text-lg font-semibold">Reserve a table</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Complete your reservation in just a few steps
        </p>
      </div>
      
      <form onSubmit={handleInitiateBooking} className="space-y-4">
        <DateSelector date={date} setDate={setDate} />
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <TimeSelector time={time} setTime={setTime} availableTimes={availableTimes} />
          <GuestSelector guests={guests} setGuests={setGuests} />
        </div>
        
        <SpecialRequestsField specialRequests={specialRequests} setSpecialRequests={setSpecialRequests} />
        
        <TableSelector 
          availableTables={availableTables} 
          selectedTable={selectedTable} 
          setSelectedTable={setSelectedTable} 
        />
        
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
        
        <div className="space-y-2 text-xs text-muted-foreground">
          <p className="text-center">
            You'll pay a ${depositAmount} deposit to secure your table
          </p>
          <p className="text-center">
            Free cancellation up to 24 hours before
          </p>
        </div>
      </form>

      {showPaymentModal && reservationId && (
        <PaymentModal
          open={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          amount={depositAmount}
          reservationId={reservationId}
          restaurantName={restaurant.name}
          onSuccess={handlePaymentCompleted}
        />
      )}
    </div>
  );
}
