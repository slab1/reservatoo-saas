
import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, Users } from 'lucide-react';
import { VisualTableSelector } from './VisualTableSelector';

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
  // Toggle between visual and list view
  const [currentViewMode, setCurrentViewMode] = React.useState<'visual' | 'list'>(viewMode);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium">Available Tables</h3>
        <div className="flex items-center gap-2">
          <Button
            variant={currentViewMode === 'visual' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCurrentViewMode('visual')}
          >
            <Table className="h-4 w-4 mr-1" />
            Visual
          </Button>
          <Button
            variant={currentViewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCurrentViewMode('list')}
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
          onSelectTable={setSelectedTable}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {availableTables.map((table) => (
            <Card 
              key={table.id}
              className={`cursor-pointer transition-all hover:border-primary ${
                selectedTable === table.id ? 'border-primary bg-primary/5' : ''
              }`}
              onClick={() => setSelectedTable(table.id)}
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
                  {selectedTable === table.id && (
                    <div className="h-6 w-6 bg-primary rounded-full text-white flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
