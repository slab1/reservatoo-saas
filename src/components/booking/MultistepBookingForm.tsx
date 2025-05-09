
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Restaurant, Table } from '@/api/types';
import { useAuth } from '@/hooks/use-auth';
import { reservationApi } from '@/api/reservation';
import { tableApi } from '@/api/table';
import { PaymentModal } from '@/components/payment/PaymentModal';
import { useIsMobile } from '@/hooks/use-mobile';
import { env } from '@/config/env';
import { StepContent, NavigationButtons, ProgressSteps } from './MultistepBookingFormSteps';

interface MultistepBookingFormProps {
  restaurant: Restaurant;
  className?: string;
}

const availableTimes = [
  '17:00',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
  '21:30',
];

export function MultistepBookingForm({ restaurant, className }: MultistepBookingFormProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMobile = useIsMobile();

  // Form state
  const [step, setStep] = useState(1);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [time, setTime] = useState<string>('19:00');
  const [guests, setGuests] = useState<string>('2');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [availableTables, setAvailableTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState(env.defaultReservationDeposit);
  const [reservationId, setReservationId] = useState<string | null>(null);

  // Check table availability
  const checkAvailability = useCallback(async () => {
    if (!date) {
      toast.error('Please select a date');
      return;
    }

    const formattedDate = format(date, 'yyyy-MM-dd');

    try {
      setIsSubmitting(true);

      if (restaurant.locations && restaurant.locations.length > 0) {
        const locationId = restaurant.locations[0].id;
        const tables = await tableApi.getAvailableTables(
          locationId,
          formattedDate,
          time,
          parseInt(guests)
        );

        const guestsCount = parseInt(guests);
        const suitableTables = tables.filter((table: Table) => table.capacity >= guestsCount);

        setAvailableTables(suitableTables);
        setSelectedTable(null); // Reset selected table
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
    } finally {
      setIsSubmitting(false);
    }
  }, [date, time, guests, restaurant.locations]);

  // Trigger availability check when date, time, or guests change
  useEffect(() => {
    if (date && time && guests && step >= 3) {
      checkAvailability();
    }
  }, [date, time, guests, step, checkAvailability]);

  const handleInitiateBooking = async () => {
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
      setIsSubmitting(true);
      const formattedDate = format(date, 'yyyy-MM-dd');
      const reservationData = {
        user_id: user.id,
        restaurant_location_id: restaurant.locations?.[0]?.id,
        table_id: selectedTable || undefined,
        reservation_date: formattedDate,
        reservation_time: time,
        party_size: parseInt(guests),
        special_requests: specialRequests,
        status: 'pending',
      };

      // Create reservation with 'pending' status
      const newReservation = await reservationApi.create(reservationData);
      setReservationId(newReservation.id);

      // Calculate deposit amount based on party size
      const calculatedDeposit = Math.max(parseInt(guests) * 5, env.defaultReservationDeposit);
      setDepositAmount(calculatedDeposit);

      // Show payment modal
      setShowPaymentModal(true);
    } catch (error) {
      console.error('Error creating reservation:', error);
      toast.error('Failed to create reservation', {
        description: error instanceof Error ? error.message : 'Please try again later',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentCompleted = () => {
    toast.success('Booking request submitted!', {
      description: `Your table request at ${restaurant.name} for ${guests} guests on ${format(
        date!,
        'EEEE, MMMM d'
      )} at ${time} is pending confirmation.`,
    });

    navigate('/booking-confirmed');
  };

  const nextStep = () => {
    if (step === 3 && availableTables.length === 0) {
      checkAvailability();
      return;
    }
    setStep((prev) => Math.min(prev + 1, 4));
  };

  const prevStep = () => {
    setStep((prev) => Math.max(prev - 1, 1));
  };

  return (
    <div className={cn('rounded-xl border border-border bg-card p-6', className)}>
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Reserve a table</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Complete your reservation in just a few steps
        </p>
      </div>
      
      {/* Progress bar */}
      <ProgressSteps step={step} isMobile={isMobile} />
      
      {/* Step content */}
      <div className="py-4">
        <StepContent 
          step={step}
          date={date}
          setDate={setDate}
          time={time}
          setTime={setTime}
          availableTimes={availableTimes}
          guests={guests}
          setGuests={setGuests}
          specialRequests={specialRequests}
          setSpecialRequests={setSpecialRequests}
          availableTables={availableTables}
          selectedTable={selectedTable}
          setSelectedTable={setSelectedTable}
          checkAvailability={checkAvailability}
          isSubmitting={isSubmitting}
          depositAmount={depositAmount}
        />
      </div>
      
      {/* Navigation buttons */}
      <NavigationButtons 
        step={step}
        nextStep={nextStep}
        prevStep={prevStep}
        isSubmitting={isSubmitting}
        availableTables={availableTables}
        handleInitiateBooking={handleInitiateBooking}
      />
      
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
