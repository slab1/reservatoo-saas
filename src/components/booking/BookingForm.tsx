
import React from 'react';
import { MultistepBookingForm } from './MultistepBookingForm';
import { Restaurant } from '@/api/types';

interface BookingFormProps {
  restaurant: Restaurant;
  className?: string;
}

export const BookingForm = ({ restaurant, className }: BookingFormProps) => {
  return <MultistepBookingForm restaurant={restaurant} className={className} />;
};
