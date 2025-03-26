
import React from 'react';
import { Table } from '@/api/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BookingFormField } from './BookingFormField';

interface TableSelectorProps {
  availableTables: Table[];
  selectedTable: string | null;
  setSelectedTable: (tableId: string) => void;
}

export const TableSelector = ({ availableTables, selectedTable, setSelectedTable }: TableSelectorProps) => {
  if (availableTables.length === 0) return null;

  return (
    <BookingFormField label="Select a table">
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
    </BookingFormField>
  );
};
