
import { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { Restaurant } from '@/api/types';
import { tableApi } from '@/api/table';
import { toast } from 'sonner';

interface UseReservationFormProps {
  restaurant: Restaurant;
}

export const useReservationForm = ({ restaurant }: UseReservationFormProps) => {
  const [step, setStep] = useState(1);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [time, setTime] = useState<string>('19:00');
  const [guests, setGuests] = useState<string>('2');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [availableTables, setAvailableTables] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [depositAmount, setDepositAmount] = useState(5);
  const [reservationId, setReservationId] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'processing' | 'completed' | 'failed'>('pending');
  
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
        const tables = await tableApi.getAvailableTables(locationId, formattedDate, time, parseInt(guests));
        
        const guestsCount = parseInt(guests);
        const suitableTables = tables.filter((table: any) => table.capacity >= guestsCount);
        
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
    } finally {
      setIsSubmitting(false);
    }
  }, [date, time, guests, restaurant.locations]);

  // Check availability when date, time, or guests change
  useEffect(() => {
    if (date && time && guests && step >= 3) {
      checkAvailability();
    }
  }, [date, time, guests, step, checkAvailability]);
  
  const nextStep = () => {
    if (step === 3 && availableTables.length === 0) {
      checkAvailability();
      return;
    }
    setStep(prev => Math.min(prev + 1, 4));
  };

  const prevStep = () => {
    setStep(prev => Math.max(prev - 1, 1));
  };
  
  // Calculate deposit amount based on party size
  useEffect(() => {
    const calculatedDeposit = Math.max(parseInt(guests) * 5, 5);
    setDepositAmount(calculatedDeposit);
  }, [guests]);

  const handlePaymentSuccess = (paymentData: any) => {
    setPaymentStatus('completed');
    setShowPaymentModal(false);
    toast.success('Payment completed successfully!');
    
    // Move to confirmation step
    setStep(5);
  };

  const handlePaymentError = (error: any) => {
    setPaymentStatus('failed');
    console.error('Payment error:', error);
    toast.error('Payment failed. Please try again.');
  };

  return {
    step,
    date,
    time,
    guests,
    specialRequests,
    isSubmitting,
    availableTables,
    selectedTable,
    showPaymentModal,
    depositAmount,
    reservationId,
    paymentStatus,
    setStep,
    setDate,
    setTime,
    setGuests,
    setSpecialRequests,
    setIsSubmitting,
    setAvailableTables,
    setSelectedTable,
    setShowPaymentModal,
    setDepositAmount,
    setReservationId,
    setPaymentStatus,
    checkAvailability,
    nextStep,
    prevStep,
    handlePaymentSuccess,
    handlePaymentError
  };
};
