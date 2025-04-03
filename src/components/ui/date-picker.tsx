"use client";

import React from "react";
import ReactDatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface DatePickerProps {
  date: Date;
  onSelect: (date: Date | null) => void;
  placeholder?: string;
  className?: string;
}

export function DatePicker({ date, onSelect, placeholder = "Select a date", className }: DatePickerProps) {
  return (
    <div className={cn("relative flex items-center", className)}>
      <ReactDatePicker
        selected={date}
        onChange={onSelect}
        dateFormat="yyyy-MM-dd"
        className="w-full px-3 py-2 border rounded-md shadow-sm text-sm bg-white dark:bg-gray-900"
        placeholderText={placeholder}
      />
      <Button variant="ghost" size="icon" className="absolute right-2">
        <CalendarIcon className="w-4 h-4 text-gray-500" />
      </Button>
    </div>
  );
}
