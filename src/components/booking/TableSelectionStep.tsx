import React from 'react';;
import { Table as TableIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TableResponse } from '@/api/table';
import { TableSelector } from './TableSelector';
import { useBookingForm } from '@/hooks/use-booking-form';

interface TableSelectionStepProps {
  availableTables: TableResponse[];
  selectedTable: string | null;
  setSelectedTable: (tableId: string | null) => void;
  checkAvailability: () => Promise<void>;
}

export const TableSelectionStep: React.FC<TableSelectionStepProps> = ({ availableTables, selectedTable, setSelectedTable, checkAvailability }) => {
  const { isSubmitting } = useBookingForm();

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium flex items-center">
        <TableIcon className="mr-2 h-5 w-5 text-primary" />
        Table Selection
      </h3>

      { !availableTables.length  && (
        <div className="text-center p-4 border border-dashed rounded-md">
          <p className="mb-4">Check table availability for the selected date, time, and party size.</p>
          <Button
            onClick={checkAvailability}
            disabled={isSubmitting} 
            className="w-full"
          >
            {isSubmitting ? 'Checking...' : 'Check Available Tables'}
          </Button>
        </div>
      ) }
        <TableSelector
          availableTables={availableTables}
          selectedTable={selectedTable}
          setSelectedTable={setSelectedTable}/>
    </div>
  );
};