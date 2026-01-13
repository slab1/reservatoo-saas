
import React, { useState, useEffect, useMemo } from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface Table {
  id: string;
  table_number: string;
  capacity: number;
  section?: string;
  is_available: boolean;
  x?: number;
  y?: number;
}

// Fixed positions for a sample restaurant layout
const TABLE_POSITIONS: Record<string, { x: number; y: number }> = {
  '1': { x: 20, y: 20 },
  '2': { x: 80, y: 20 },
  '3': { x: 20, y: 80 },
  '4': { x: 80, y: 80 },
  '5': { x: 50, y: 50 },
  '6': { x: 20, y: 50 },
  '7': { x: 80, y: 50 },
  '8': { x: 50, y: 20 },
  '9': { x: 50, y: 80 },
  '10': { x: 35, y: 35 },
};

// Sample sections for restaurant
const SECTIONS = {
  'main': 'Main Dining',
  'window': 'Window View',
  'bar': 'Near Bar',
  'outdoor': 'Outdoor',
  'private': 'Private Room'
};

interface VisualTableSelectorProps {
  availableTables: Table[];
  selectedTable: string | null;
  onSelectTable: (tableId: string) => void;
  className?: string;
}

export function VisualTableSelector({
  availableTables,
  selectedTable,
  onSelectTable,
  className
}: VisualTableSelectorProps) {
  const [selectedSection, setSelectedSection] = useState<string | null>(null);

  // Assign positions to tables
  const tables = useMemo(() => {
    return availableTables.map(table => {
      // Use predefined positions or default to random positions within bounds
      // Use a seed-based approach or fixed mapping to avoid re-randomizing on every render
      const position = TABLE_POSITIONS[table.table_number] || {
        x: Math.floor(Math.abs(Math.sin(parseInt(table.id.substring(0, 8), 16) || 0)) * 80) + 10,
        y: Math.floor(Math.abs(Math.cos(parseInt(table.id.substring(0, 8), 16) || 0)) * 80) + 10
      };

      return {
        ...table,
        x: position.x,
        y: position.y
      };
    });
  }, [availableTables]);

  // Set initial section if we have tables
  useEffect(() => {
    if (tables.length > 0 && !selectedSection) {
      const availableSections = Array.from(new Set(tables.map(t => t.section).filter(Boolean)));
      if (availableSections.length > 0) {
        setSelectedSection(availableSections[0] as string);
      }
    }
    // Only run when tables change to set initial section if none selected
  }, [tables, selectedSection]);

  // Get unique sections from tables
  const sections = Array.from(new Set(tables.map(t => t.section).filter(Boolean)));

  // Filter tables by section if needed
  const filteredTables = selectedSection 
    ? tables.filter(table => table.section === selectedSection)
    : tables;

  return (
    <TooltipProvider>
      <div className={cn("space-y-4", className)}>
      {sections.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <div className="text-sm font-medium mr-2 flex items-center">Sections:</div>
          {sections.map(section => section && (
            <button
              key={section}
              className={cn(
                "px-3 py-1 text-sm rounded-full transition-colors",
                selectedSection === section 
                  ? "bg-primary text-primary-foreground" 
                  : "bg-muted hover:bg-muted/80"
              )}
              onClick={() => setSelectedSection(section)}
            >
              {SECTIONS[section as keyof typeof SECTIONS] || section}
            </button>
          ))}
          {selectedSection && (
            <button
              className="px-2 py-1 text-sm rounded-full bg-muted hover:bg-muted/80 flex items-center"
              onClick={() => setSelectedSection(null)}
            >
              <X className="h-3 w-3 mr-1" /> All Sections
            </button>
          )}
        </div>
      )}
      
      <div className="relative h-[300px] w-full border border-border rounded-lg bg-muted/20">
        {/* Restaurant Layout */}
        <div className="absolute top-2 left-2 right-2 bottom-2">
          {/* Visual indications for restaurant features */}
          <div className="absolute top-0 left-0 h-full w-1 bg-primary/20 rounded"></div>
          <div className="absolute top-0 left-0 h-1 w-full bg-primary/20 rounded"></div>
          <div className="absolute top-0 right-0 h-full w-1 bg-primary/20 rounded"></div>
          <div className="absolute bottom-0 left-0 h-1 w-full bg-primary/20 rounded"></div>
          
          {/* Bar area indication */}
          <div className="absolute top-5 right-5 h-20 w-40 bg-muted/40 rounded-lg flex items-center justify-center text-xs text-muted-foreground">
            Bar Area
          </div>
          
          {/* Entrance indication */}
          <div className="absolute bottom-5 left-[50%] -translate-x-[50%] h-10 w-20 bg-muted/40 rounded-lg flex items-center justify-center text-xs text-muted-foreground">
            Entrance
          </div>
          
          {/* Tables */}
          {filteredTables.map((table) => {
            const isSelected = table.id === selectedTable;
            
            return (
              <Tooltip key={table.id}>
                <TooltipTrigger asChild>
                    <button
                      className={cn(
                        "absolute transform -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-200",
                        table.capacity <= 2 ? "h-10 w-10" : 
                        table.capacity <= 4 ? "h-12 w-12" : 
                        table.capacity <= 6 ? "h-14 w-14" : "h-16 w-16",
                        isSelected 
                          ? "bg-primary text-primary-foreground ring-4 ring-primary/20" 
                          : "bg-card hover:bg-accent shadow-sm border border-border"
                      )}
                      style={{ 
                        left: `${table.x}%`, 
                        top: `${table.y}%` 
                      }}
                      onClick={() => onSelectTable(table.id)}
                    >
                      <div className="flex flex-col items-center justify-center h-full w-full">
                        <span className="text-xs font-medium">#{table.table_number}</span>
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="text-sm space-y-1">
                      <p className="font-medium">Table {table.table_number}</p>
                      <p>Seats: {table.capacity}</p>
                      {table.section && (
                        <p>Section: {SECTIONS[table.section as keyof typeof SECTIONS] || table.section}</p>
                      )}
                    </div>
                  </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
        
        {/* Legend */}
        <div className="absolute bottom-2 right-2 bg-background/80 rounded p-2 text-xs space-y-1">
          <div className="flex items-center">
            <div className="h-3 w-3 rounded-full bg-card border border-border mr-1"></div>
            <span>Available Table</span>
          </div>
          <div className="flex items-center">
            <div className="h-3 w-3 rounded-full bg-primary mr-1"></div>
            <span>Selected Table</span>
          </div>
        </div>
      </div>
      
      <div className="text-sm text-muted-foreground italic">
        Select a table on the map to reserve. Table size indicates seating capacity.
      </div>
    </div>
    </TooltipProvider>
  );
}
