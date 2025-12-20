
import React from 'react';
import { Table as TableIcon, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table } from '@/api/table';
import { TableSelector } from './TableSelector';
import { useBookingForm } from '@/hooks/use-booking-form';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { tableApi } from '@/api/table';

interface TableSelectionStepProps {
  availableTables: Table[];
  selectedTable: string | null;
  setSelectedTable: (tableId: string | null) => void;
  checkAvailability: () => Promise<void>;
}

export const TableSelectionStep: React.FC<TableSelectionStepProps> = ({
  availableTables,
  selectedTable,
  setSelectedTable,
  checkAvailability
}) => {
  const { isSubmitting } = useBookingForm();
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [hasCheckedAvailability, setHasCheckedAvailability] = React.useState(false);

  const handleCheckAvailability = async () => {
    try {
      setIsRefreshing(true);
      setHasCheckedAvailability(true);
      await checkAvailability();
      if (availableTables.length === 0) {
        toast.error("No tables available for the selected criteria");
      } else {
        toast.success(`Found ${availableTables.length} available tables`);
      }
    } catch (error) {
      console.error("Error checking availability:", error);
      toast.error("Failed to check availability. Please try again.");
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium flex items-center">
        <TableIcon className="mr-2 h-5 w-5 text-primary" />
        Table Selection
      </h3>

      {isRefreshing && hasCheckedAvailability ? (
        <Card className="p-6">
          <div className="space-y-4">
            <Skeleton className="h-4 w-48" />
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-3/4" />
            </div>
          </div>
        </Card>
      ) : !availableTables.length ? (
        <Card className="p-6 text-center">
          <div className="flex flex-col items-center gap-4">
            <TableIcon className="h-12 w-12 text-muted-foreground" />
            <div>
              <h4 className="font-medium mb-1">Check Table Availability</h4>
              <p className="mb-4 text-sm text-muted-foreground">
                See which tables are available for your selected date, time, and party size.
              </p>
            </div>
            <Button
              onClick={handleCheckAvailability}
              disabled={isSubmitting || isRefreshing}
              className="w-full sm:w-auto"
              isLoading={isRefreshing}
            >
              {!isRefreshing && <RefreshCw className="h-4 w-4 mr-2" />}
              Check Available Tables
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              {availableTables.length} {availableTables.length === 1 ? 'table' : 'tables'} available
            </p>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleCheckAvailability}
              isLoading={isRefreshing}
            >
              {!isRefreshing && <RefreshCw className="h-4 w-4 mr-1" />}
              Refresh
            </Button>
          </div>
          
          <TableSelector
            availableTables={availableTables}
            selectedTable={selectedTable}
            setSelectedTable={setSelectedTable}
          />
        </div>
      )}
    </div>
  );
};
