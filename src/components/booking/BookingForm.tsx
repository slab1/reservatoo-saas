
import React from 'react';
import { MultistepBookingForm } from './MultistepBookingForm';
import { Restaurant } from '@/api/types';
import { ErrorBoundary } from '@/components/ErrorBoundary';

interface BookingFormProps {
  restaurant: Restaurant;
  className?: string;
}

export const BookingForm = ({ restaurant, className }: BookingFormProps) => {
  if (!restaurant) {
    console.error("BookingForm received null restaurant");
    return (
      <div className="p-4 border border-yellow-300 bg-yellow-50 rounded-md text-yellow-800">
        Restaurant information is not available
      </div>
    );
  }
  
  return (
    <ErrorBoundary>
      <MultistepBookingForm restaurant={restaurant} className={className} />
    </ErrorBoundary>
  );
};
