import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { DAYS_OF_WEEK, DayOfWeek } from "@/api/restaurant/constants";

interface OperatingHours {
  open: string;
  close: string;
  closed?: boolean;
}

interface OperatingHoursEditorProps {
  value: Record<string, OperatingHours>;
  onChange: (value: Record<string, OperatingHours>) => void;
}

export function OperatingHoursEditor({ value, onChange }: OperatingHoursEditorProps) {
  const handleDayChange = (day: DayOfWeek, field: keyof OperatingHours, newValue: string | boolean) => {
    const updatedHours = {
      ...value,
      [day]: {
        ...value[day],
        [field]: newValue,
      },
    };
    onChange(updatedHours);
  };

  const applyMondayToAll = () => {
    const mondayHours = value.monday;
    const updatedHours = { ...value };
    DAYS_OF_WEEK.forEach((day) => {
      if (day !== "monday") {
        updatedHours[day] = { ...mondayHours };
      }
    });
    onChange(updatedHours);
  };

  return (
    <div className="space-y-4 rounded-xl border bg-background p-4 sm:p-4 shadow-sm w-full max-w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-2">
        <h4 className="font-medium text-sm">Weekly Schedule</h4>
        <Button 
          type="button" 
          variant="outline" 
          size="sm" 
          onClick={applyMondayToAll}
          className="text-xs min-h-[44px] sm:h-8 sm:min-h-0 rounded-lg w-full sm:w-auto"
        >
          Apply Monday to all days
        </Button>
      </div>
      
      <div className="space-y-3 sm:space-y-2">
        {DAYS_OF_WEEK.map((day) => {
          const dayHours = value[day] || { open: "09:00", close: "21:00", closed: false };
          return (
            <div key={day} className="flex flex-col sm:grid sm:grid-cols-[110px_1fr_1fr_auto] gap-2 sm:gap-3 sm:items-center rounded-lg bg-muted/30 px-3 py-3 sm:py-2 border">
              <label htmlFor={`closed-${day}`} className="capitalize text-sm font-medium cursor-pointer min-h-[24px] flex items-center">{day}</label>
              <div className="grid grid-cols-2 gap-2 sm:contents">
                <Input
                  type="time"
                  value={dayHours.open}
                  onChange={(e) => handleDayChange(day, "open", e.target.value)}
                  disabled={dayHours.closed}
                  className={`min-h-[44px] ${dayHours.closed ? "opacity-50" : "bg-background"}`}
                  aria-label={`${day} open time`}
                />
                <Input 
                  type="time" 
                  value={dayHours.close}
                  onChange={(e) => handleDayChange(day, "close", e.target.value)}
                  disabled={dayHours.closed}
                  className={`min-h-[44px] ${dayHours.closed ? "opacity-50" : "bg-background"}`}
                  aria-label={`${day} close time`}
                />
              </div>
              <div className="flex items-center space-x-2 min-h-[44px] sm:min-h-0">
                <Checkbox
                  id={`closed-${day}`}
                  checked={!!dayHours.closed}
                  onCheckedChange={(checked) => handleDayChange(day, "closed", !!checked)}
                  className="shrink-0"
                />
                <label htmlFor={`closed-${day}`} className="text-sm cursor-pointer select-none flex items-center min-h-[44px] sm:min-h-0">Closed</label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
