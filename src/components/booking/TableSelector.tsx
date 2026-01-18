
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table as TableIcon, Users, Info, Check } from 'lucide-react';
import { VisualTableSelector } from './VisualTableSelector';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface TableSelectorProps {
  availableTables: any[];
  selectedTable: string | null;
  setSelectedTable: (tableId: string) => void;
  viewMode?: 'visual' | 'list';
}

export function TableSelector({
  availableTables,
  selectedTable,
  setSelectedTable,
  viewMode = 'visual'
}: TableSelectorProps) {
  const { toast } = useToast();
  // Toggle between visual and list view
  const [currentViewMode, setCurrentViewMode] = React.useState<'visual' | 'list'>(viewMode);

  const handleSelectTable = (tableId: string) => {
    setSelectedTable(tableId);
    const selectedTableInfo = (availableTables || []).find(table => table && table.id === tableId);
    
    if (selectedTableInfo) {
      toast({
        title: `Table ${selectedTableInfo.table_number} selected`,
        description: `Seats ${selectedTableInfo.capacity} people${selectedTableInfo.section ? ` in ${selectedTableInfo.section}` : ''}`,
        duration: 2000,
      });
    }
  };

  const handleViewModeChange = (mode: 'visual' | 'list') => {
    setCurrentViewMode(mode);
    toast({
      title: `View changed to ${mode} mode`,
      description: mode === 'visual' ? 'Visual floor plan view activated' : 'List view activated',
      duration: 1500,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">Available Tables</h3>
        <div className="flex items-center gap-2">
          <Button
            variant={currentViewMode === 'visual' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleViewModeChange('visual')}
          >
            <TableIcon className="h-4 w-4 mr-1" />
            Visual
          </Button>
          <Button
            variant={currentViewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleViewModeChange('list')}
          >
            <Users className="h-4 w-4 mr-1" />
            List
          </Button>
        </div>
      </div>

      {currentViewMode === 'visual' ? (
        <VisualTableSelector
          availableTables={availableTables}
          selectedTable={selectedTable}
          onSelectTable={handleSelectTable}
        />
      ) : (
        <TooltipProvider>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(availableTables || []).filter(Boolean).map((table, index) => (
              <Card 
                key={table.id || `table-${table.table_number}-${index}`}
                className={`cursor-pointer transition-all hover:border-primary ${
                  selectedTable === table.id ? 'border-primary bg-primary/5' : ''
                }`}
                onClick={() => handleSelectTable(table.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Table {table.table_number}</p>
                      <p className="text-sm text-muted-foreground">
                        Seats {table.capacity} {table.capacity === 1 ? 'person' : 'people'}
                      </p>
                      {table.section && (
                        <p className="text-xs text-muted-foreground">{table.section}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Info className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Table details: {table.attributes || 'Standard table'}</p>
                        </TooltipContent>
                      </Tooltip>
                      {selectedTable === table.id && (
                        <div className="h-6 w-6 bg-primary rounded-full text-white flex items-center justify-center">
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TooltipProvider>
      )}
    </div>
  );
}
