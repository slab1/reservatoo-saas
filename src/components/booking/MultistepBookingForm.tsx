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
<<<<<<< HEAD

// Import form components
import { DateSelector } from './DateSelector';
import { TimeSelector } from './TimeSelector';
import { GuestSelector } from './GuestSelector';
import { SpecialRequestsField } from './SpecialRequestsField';
import { TableSelector } from './TableSelector';

// Import icons
import {
  CheckCircle,
  ChevronRight,
  CalendarDays,
  Users,
  Clock,
  MessageSquare,
  CreditCard,
  TableIcon,
} from 'lucide-react';
=======
>>>>>>> 531d139ff3527dd0868dc2ada1c331bbc5cf797a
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

<<<<<<< HEAD
  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center">
              <CalendarDays className="mr-2 h-5 w-5 text-primary" />
              Select Date and Time
            </h3>
            <DateSelector date={date} setDate={setDate} />
            <TimeSelector time={time} setTime={setTime} availableTimes={availableTimes} />
          </div>
        );
      case 2:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center">
              <Users className="mr-2 h-5 w-5 text-primary" />
              Party Details
            </h3>
            <GuestSelector guests={guests} setGuests={setGuests} />
            <SpecialRequestsField
              specialRequests={specialRequests}
              setSpecialRequests={setSpecialRequests}
            />
          </div>
        );
      case 3:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center">
              <TableIcon className="mr-2 h-5 w-5 text-primary" />
              Table Selection
            </h3>
            {availableTables.length === 0 ? (
              <div className="text-center p-4 border border-dashed rounded-md">
                <p className="mb-4">Let's check if tables are available for your party</p>
                <Button
                  onClick={checkAvailability}
                  disabled={isSubmitting}
                  className="w-full"
                >
                  {isSubmitting ? 'Checking...' : 'Check Availability'}
                </Button>
              </div>
            ) : (
              <TableSelector
                availableTables={availableTables}
                selectedTable={selectedTable}
                setSelectedTable={setSelectedTable}
              />
            )}
          </div>
        );
      case 4:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-medium flex items-center">
              <CheckCircle className="mr-2 h-5 w-5 text-primary" />
              Confirm Reservation
            </h3>
            <div className="space-y-3 border rounded-md p-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date:</span>
                <span className="font-medium">
                  {date ? format(date, 'EEEE, MMMM d') : 'Not selected'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Time:</span>
                <span className="font-medium">{time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Party Size:</span>
                <span className="font-medium">{guests} guests</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Table:</span>
                <span className="font-medium">
                  {selectedTable
                    ? `Table ${
                        availableTables.find((t) => t.id === selectedTable)?.table_number
                      }`
                    : 'Not selected'}
                </span>
              </div>
              {specialRequests && (
                <div>
                  <span className="text-muted-foreground">Special Requests:</span>
                  <p className="mt-1 text-sm">{specialRequests}</p>
                </div>
              )}
              <div className="pt-3 border-t mt-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <CreditCard className="h-4 w-4 mr-2 text-primary" />
                    <span className="text-muted-foreground">Deposit:</span>
                  </div>
                  <span className="font-medium">${depositAmount}.00</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Refundable with 24hr cancellation notice
                </p>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  // Progress indicators
  const progressSteps = [
    { name: 'Date & Time', icon: CalendarDays },
    { name: 'Party Details', icon: Users },
    { name: 'Table', icon: TableIcon },
    { name: 'Special Requests', icon: MessageSquare },
    { name: 'Confirm', icon: CheckCircle },
    { name: 'Payment', icon: CreditCard },
    { name: 'Done', icon: CheckCircle },
  ];

=======
>>>>>>> 531d139ff3527dd0868dc2ada1c331bbc5cf797a
  return (
    <div className={cn('rounded-xl border border-border bg-card p-6', className)}>
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Reserve a table</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Complete your reservation in just a few steps
        </p>
      </div>
<<<<<<< HEAD

      {/* Progress bar for desktop */}
      {!isMobile && (
        <div className="mb-6">
          <div className="flex justify-between">
            {progressSteps.map((stepItem, index) => (
              <div
                key={index}
                className={`flex flex-col items-center w-1/4 ${
                  index < step ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    index + 1 === step
                      ? 'bg-primary text-white'
                      : index + 1 < step
                      ? 'bg-primary/20 text-primary'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <stepItem.icon className="h-5 w-5" />
                </div>
                <span
                  className={`text-xs mt-2 ${index + 1 === step ? 'font-medium' : ''}`}
                >
                  {stepItem.name}
                </span>
              </div>
            ))}
          </div>
          <div className="w-full bg-muted h-1 mt-3 rounded-full overflow-hidden">
            <div
              className="bg-primary h-full transition-all duration-300"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Mobile step indicator */}
      {isMobile && (
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-medium">Step {step} of 4</p>
          <div className="text-sm text-muted-foreground">{progressSteps[step - 1].name}</div>
        </div>
      )}

      {/* Step content */}
      <div className="py-4">{renderStepContent()}</div>

      {/* Navigation buttons */}
      <div className={`mt-6 ${step > 1 ? 'flex justify-between' : 'flex justify-end'}`}>
        {step > 1 && (
          <Button type="button" variant="outline" onClick={prevStep}>
            Back
          </Button>
        )}

        {step < 4 ? (
          <Button
            type="button"
            onClick={nextStep}
            disabled={step === 3 && availableTables.length === 0 && isSubmitting}
          >
            {step === 3 && availableTables.length === 0 ? (
              isSubmitting ? 'Checking...' : 'Check Availability'
            ) : (
              <>
                Continue <ChevronRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        ) : (
          <Button onClick={handleInitiateBooking} disabled={isSubmitting}>
            {isSubmitting ? 'Processing...' : 'Complete Reservation'}
          </Button>
        )}
      </div>

=======
      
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
      
>>>>>>> 531d139ff3527dd0868dc2ada1c331bbc5cf797a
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