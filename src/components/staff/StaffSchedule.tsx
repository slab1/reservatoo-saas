import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, Plus, Clock, Users, ChevronLeft, ChevronRight } from "lucide-react";

interface ShiftType {
  id: string;
  name: string;
  start_time: string;
  end_time: string;
  color: string;
}

interface ScheduleEntry {
  id: string;
  staff_id: string;
  staff_name: string;
  staff_role: string;
  date: string;
  shift_type: ShiftType;
}

const SHIFT_TYPES: ShiftType[] = [
  { id: "morning", name: "Morning", start_time: "06:00", end_time: "14:00", color: "bg-blue-500" },
  { id: "afternoon", name: "Afternoon", start_time: "14:00", end_time: "22:00", color: "bg-green-500" },
  { id: "night", name: "Night", start_time: "22:00", end_time: "06:00", color: "bg-purple-500" },
  { id: "split", name: "Split", start_time: "11:00", end_time: "15:00", color: "bg-orange-500" },
];

const DAYS_OF_WEEK = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
];

// Mock data - in real app, this would come from your database
const MOCK_SCHEDULE: ScheduleEntry[] = [
  {
    id: "1",
    staff_id: "staff-1",
    staff_name: "John Doe",
    staff_role: "waiter",
    date: "2024-01-15",
    shift_type: SHIFT_TYPES[0]
  },
  {
    id: "2",
    staff_id: "staff-2",
    staff_name: "Jane Smith",
    staff_role: "chef",
    date: "2024-01-15",
    shift_type: SHIFT_TYPES[1]
  },
];

export default function StaffSchedule() {
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [viewMode, setViewMode] = useState<"week" | "month">("week");

  const getWeekDates = (date: Date) => {
    const week = [];
    const startOfWeek = new Date(date);
    startOfWeek.setDate(date.getDate() - date.getDay() + 1); // Start from Monday
    
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      week.push(day);
    }
    return week;
  };

  const weekDates = getWeekDates(currentWeek);

  const getScheduleForDate = (date: Date): ScheduleEntry[] => {
    const dateStr = date.toISOString().split('T')[0];
    return MOCK_SCHEDULE.filter(entry => entry.date === dateStr);
  };

  const navigateWeek = (direction: "prev" | "next") => {
    const newDate = new Date(currentWeek);
    newDate.setDate(currentWeek.getDate() + (direction === "next" ? 7 : -7));
    setCurrentWeek(newDate);
  };

  const getShiftBadgeVariant = (shiftType: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (shiftType) {
      case "morning": return "default";
      case "afternoon": return "secondary";
      case "night": return "destructive";
      default: return "outline";
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Staff Schedule</h1>
          <p className="text-muted-foreground">Manage staff shifts and scheduling</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Plus className="h-4 w-4 mr-2" />
            Add Shift
          </Button>
          <Select value={viewMode} onValueChange={(value) => setViewMode(value as "week" | "month")}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Week View</SelectItem>
              <SelectItem value="month">Month View</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Schedule Navigation */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Week of {weekDates[0].toLocaleDateString()} - {weekDates[6].toLocaleDateString()}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigateWeek("prev")}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={() => setCurrentWeek(new Date())}>
                Today
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigateWeek("next")}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {weekDates.map((date, index) => {
              const daySchedule = getScheduleForDate(date);
              const isToday = date.toDateString() === new Date().toDateString();
              
              return (
                <div key={index} className={`p-4 border rounded-lg ${isToday ? 'border-primary bg-primary/5' : 'border-border'}`}>
                  <div className="text-center mb-3">
                    <p className="text-sm font-medium">{DAYS_OF_WEEK[index]}</p>
                    <p className={`text-lg font-bold ${isToday ? 'text-primary' : 'text-foreground'}`}>
                      {date.getDate()}
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    {daySchedule.length > 0 ? (
                      daySchedule.map((entry) => (
                        <div key={entry.id} className="p-2 bg-muted rounded text-xs">
                          <p className="font-medium truncate">{entry.staff_name}</p>
                          <Badge 
                            variant={getShiftBadgeVariant(entry.shift_type.id)} 
                            className="text-xs"
                          >
                            {entry.shift_type.name}
                          </Badge>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-muted-foreground text-center py-4">
                        No shifts
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Shift Types Legend */}
      <Card>
        <CardHeader>
          <CardTitle>Shift Types</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SHIFT_TYPES.map((shift) => (
              <div key={shift.id} className="flex items-center gap-3 p-3 border rounded-lg">
                <div className={`w-4 h-4 rounded ${shift.color}`}></div>
                <div>
                  <p className="font-medium">{shift.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {shift.start_time} - {shift.end_time}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Week's Shifts</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24</div>
            <p className="text-xs text-muted-foreground">
              +2 from last week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Staff Scheduled</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <p className="text-xs text-muted-foreground">
              All positions covered
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Coverage Rate</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">95%</div>
            <p className="text-xs text-muted-foreground">
              3 open slots remaining
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}