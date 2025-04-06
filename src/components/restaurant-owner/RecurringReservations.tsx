
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { CalendarIcon, Plus, Settings, Users, Calendar as CalendarIcon2, Clock, X, Check } from "lucide-react";
import { toast } from "sonner";

interface RecurringReservationsProps {
  restaurantId: string;
}

type RecurringReservation = {
  id: string;
  name: string;
  email: string;
  phone: string;
  partySize: number;
  dayOfWeek: string;
  time: string;
  tableId?: string;
  notes?: string;
  startDate: Date;
  endDate?: Date;
};

export function RecurringReservations({ restaurantId }: RecurringReservationsProps) {
  const [recurringReservations, setRecurringReservations] = useState<RecurringReservation[]>([
    {
      id: '1',
      name: 'Business Lunch - Johnson Co.',
      email: 'bookings@johnsonco.com',
      phone: '555-123-4567',
      partySize: 6,
      dayOfWeek: 'Tuesday',
      time: '12:30',
      tableId: 'table-1',
      notes: 'Corner table preferred',
      startDate: new Date('2024-12-01')
    },
    {
      id: '2',
      name: 'Friday Night Regulars',
      email: 'smith@example.com',
      phone: '555-987-6543',
      partySize: 4,
      dayOfWeek: 'Friday',
      time: '19:00',
      tableId: 'table-4',
      startDate: new Date('2024-11-15'),
      endDate: new Date('2025-01-15')
    },
  ]);
  
  const [showNewReservationDialog, setShowNewReservationDialog] = useState(false);
  const [newReservation, setNewReservation] = useState<Partial<RecurringReservation>>({
    partySize: 2,
    dayOfWeek: 'Friday',
    time: '19:00',
    startDate: new Date()
  });
  
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date | undefined>();

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  const handleAddRecurringReservation = () => {
    if (!newReservation.name || !newReservation.email || !newReservation.phone || 
        !newReservation.partySize || !newReservation.dayOfWeek || !newReservation.time || !startDate) {
      toast.error("Please fill in all required fields");
      return;
    }
    
    const completedReservation: RecurringReservation = {
      id: `recurring-${Date.now()}`,
      name: newReservation.name!,
      email: newReservation.email!,
      phone: newReservation.phone!,
      partySize: newReservation.partySize!,
      dayOfWeek: newReservation.dayOfWeek!,
      time: newReservation.time!,
      notes: newReservation.notes,
      startDate: startDate!,
      endDate: endDate
    };
    
    setRecurringReservations([...recurringReservations, completedReservation]);
    toast.success("Recurring reservation created successfully");
    setShowNewReservationDialog(false);
    
    // Reset form
    setNewReservation({
      partySize: 2,
      dayOfWeek: 'Friday',
      time: '19:00',
      startDate: new Date()
    });
    setStartDate(undefined);
    setEndDate(undefined);
  };
  
  const handleDeleteReservation = (id: string) => {
    setRecurringReservations(recurringReservations.filter(r => r.id !== id));
    toast.success("Recurring reservation removed");
  };
  
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle>Recurring Reservations</CardTitle>
            <CardDescription>Manage regular bookings for your loyal customers</CardDescription>
          </div>
          <Dialog open={showNewReservationDialog} onOpenChange={setShowNewReservationDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Recurring Reservation
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[550px]">
              <DialogHeader>
                <DialogTitle>Create Recurring Reservation</DialogTitle>
                <DialogDescription>
                  Set up a regular booking for loyal customers
                </DialogDescription>
              </DialogHeader>
              
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <Label htmlFor="name">Reservation Name/Group</Label>
                    <Input 
                      id="name" 
                      placeholder="Business Lunch - Acme Inc" 
                      value={newReservation.name || ''}
                      onChange={(e) => setNewReservation({...newReservation, name: e.target.value})}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="email">Contact Email</Label>
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="contact@example.com" 
                      value={newReservation.email || ''}
                      onChange={(e) => setNewReservation({...newReservation, email: e.target.value})}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="phone">Contact Phone</Label>
                    <Input 
                      id="phone" 
                      placeholder="555-123-4567" 
                      value={newReservation.phone || ''}
                      onChange={(e) => setNewReservation({...newReservation, phone: e.target.value})}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="dayOfWeek">Day of Week</Label>
                    <Select 
                      value={newReservation.dayOfWeek} 
                      onValueChange={(value) => setNewReservation({...newReservation, dayOfWeek: value})}
                    >
                      <SelectTrigger id="dayOfWeek">
                        <SelectValue placeholder="Select day" />
                      </SelectTrigger>
                      <SelectContent>
                        {daysOfWeek.map(day => (
                          <SelectItem key={day} value={day}>{day}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="time">Time</Label>
                    <Select 
                      value={newReservation.time} 
                      onValueChange={(value) => setNewReservation({...newReservation, time: value})}
                    >
                      <SelectTrigger id="time">
                        <SelectValue placeholder="Select time" />
                      </SelectTrigger>
                      <SelectContent>
                        {['17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00'].map(time => (
                          <SelectItem key={time} value={time}>{time}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="partySize">Party Size</Label>
                    <Select 
                      value={String(newReservation.partySize)} 
                      onValueChange={(value) => setNewReservation({...newReservation, partySize: Number(value)})}
                    >
                      <SelectTrigger id="partySize">
                        <SelectValue placeholder="Select size" />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20].map(size => (
                          <SelectItem key={size} value={String(size)}>{size} {size === 1 ? 'person' : 'people'}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Start Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal mt-2"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {startDate ? format(startDate, "PPP") : "Select date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={startDate}
                          onSelect={setStartDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  
                  <div>
                    <Label>End Date (Optional)</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal mt-2"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {endDate ? format(endDate, "PPP") : "Select date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={endDate}
                          onSelect={setEndDate}
                          initialFocus
                          disabled={(date) => !startDate || date < startDate}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  
                  <div className="col-span-2">
                    <Label htmlFor="notes">Special Notes</Label>
                    <Input 
                      id="notes" 
                      placeholder="Any special requests or notes" 
                      value={newReservation.notes || ''}
                      onChange={(e) => setNewReservation({...newReservation, notes: e.target.value})}
                    />
                  </div>
                </div>
              </div>
              
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowNewReservationDialog(false)}>Cancel</Button>
                <Button onClick={handleAddRecurringReservation}>Save Recurring Reservation</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <div className="border-t">
          {recurringReservations.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <CalendarIcon2 className="mx-auto h-12 w-12 mb-3 text-muted-foreground/50" />
              <p>No recurring reservations yet</p>
              <p className="text-sm mt-2">Create your first recurring reservation to get started</p>
            </div>
          ) : (
            <div className="divide-y">
              {recurringReservations.map((reservation) => (
                <div key={reservation.id} className="grid md:grid-cols-4 gap-4 p-6 hover:bg-muted/30 transition-colors">
                  <div className="space-y-1">
                    <h3 className="font-medium">{reservation.name}</h3>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Users className="h-4 w-4 mr-1" />
                      <span>Party of {reservation.partySize}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {reservation.email} • {reservation.phone}
                    </p>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="text-sm font-medium">Schedule</div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <CalendarIcon2 className="h-4 w-4 mr-1" />
                      <span>Every {reservation.dayOfWeek}</span>
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Clock className="h-4 w-4 mr-1" />
                      <span>{reservation.time}</span>
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="text-sm font-medium">Duration</div>
                    <p className="text-sm text-muted-foreground">
                      From {format(reservation.startDate, "PPP")}
                    </p>
                    {reservation.endDate ? (
                      <p className="text-sm text-muted-foreground">
                        Until {format(reservation.endDate, "PPP")}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Ongoing (no end date)
                      </p>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-end space-x-2">
                    <Button variant="outline" size="sm">
                      <Settings className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="text-red-500 hover:text-red-700"
                      onClick={() => handleDeleteReservation(reservation.id)}
                    >
                      <X className="h-4 w-4 mr-1" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
