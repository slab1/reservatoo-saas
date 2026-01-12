import React from 'react';
import { Users } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BookingFormField } from './BookingFormField';

interface GuestSelectorProps {
  guests: string;
  setGuests: (guests: string) => void;
}

export const GuestSelector = ({ guests, setGuests }: GuestSelectorProps) => {
  return (
    <BookingFormField label="Guests">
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
          {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20].map((num) => (
            <SelectItem key={num} value={num.toString()}>
              {num} {num === 1 ? 'person' : 'people'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </BookingFormField>
  );
};
