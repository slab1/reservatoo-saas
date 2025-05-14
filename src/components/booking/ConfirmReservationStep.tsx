import React from 'react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Table } from '@/api/table';

interface ConfirmReservationStepProps {
  date: Date | undefined;
  time: string;
  guests: string;
  availableTables: Table[];
  selectedTable: string | null;
  specialRequests: string;
  depositAmount: number;
  restaurantName: string;
}


/**
 * ConfirmReservationStep component displays the reservation details for confirmation.
 * @param {ConfirmReservationStepProps} props - The properties for the component.
 * @returns {JSX.Element} The rendered component.
 */
export const ConfirmReservationStep: React.FC<ConfirmReservationStepProps> = ({ date, time, guests, availableTables, selectedTable, specialRequests, depositAmount, restaurantName }) => {
    const getTableName = (tableId: string | null, tables: Table[]): string => {
      const table = tables.find((t) => t.id === tableId);
<<<<<<< HEAD
      if (table) {
        return `Table ${table.table_number} (${table.section || 'Main Area'})`;
=======
      if (table && table.restaurant_location_id) {
        return table.restaurant_location_id
>>>>>>> ba3b116 (files modified)
      }
      return 'N/A';
    };
    const formattedDate = date ? format(date, 'EEEE, MMMM dd, yyyy') : 'N/A';
    return (
        <div className="space-y-4">
            <h3 className="text-lg font-medium">Confirm Your Reservation Details</h3>
            <div className="space-y-2">
                <p>
                    <span className="font-medium">Restaurant:</span> {restaurantName}
                </p>
                <p>
                    <span className="font-medium">Date:</span> {formattedDate}
                </p>
                <p>
                    <span className="font-medium">Time:</span> {time}
                </p>
                <p>
                    <span className="font-medium">Party Size:</span> {guests} guests
                </p>
                {selectedTable && (
                    <p>
                        <span className="font-medium">Table:</span> {getTableName(selectedTable, availableTables)}
                    </p>
                )}
                {specialRequests && (
                    <p>
                        <span className="font-medium">Special Requests:</span> {specialRequests}
                    </p>
                )}
                <p>
                  <span className="font-medium">Deposit Amount:</span> <Badge>{depositAmount} $</Badge>
                </p>
            </div>
        </div>
    );
};
