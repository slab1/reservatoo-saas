import { useState } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { tableApi } from "@/api/table";
import { createReservation } from "@/api/reservation/mutations";
import { useAuth } from "@/hooks/use-auth";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table } from "@/api/table";
import { ConfirmReservationStep } from "./ConfirmReservationStep";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const formSchema = z.object({
  date: z.date({ required_error: "Please select a date" }),
  time: z.string().min(1, { message: "Please select a time" }),
  guests: z.string().min(1, { message: "Please select number of guests" }),
  tableId: z.string().optional(),
  specialRequests: z.string().optional(),
});

export const timeOptions = [
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
];

export const guestOptions = ["1", "2", "3", "4", "5", "6", "7", "8"];

interface MultistepBookingFormProps {
  locationId: string;
  restaurantName: string;
  className?: string;
}

export function MultistepBookingForm({ locationId, restaurantName, className }: MultistepBookingFormProps) {
  const [step, setStep] = useState(1);
  const [availableTables, setAvailableTables] = useState<Table[]>([]);
  const [depositAmount, setDepositAmount] = useState(15); // Default deposit amount
  const { user } = useAuth();
  const navigate = useNavigate();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      time: "",
      guests: "2",
      tableId: undefined,
      specialRequests: "",
    },
  });

  const { formState } = form;
  
  const onCheckAvailability = async (values: z.infer<typeof formSchema>) => {
    if (!user) {
      toast.error("Please sign in to make a reservation");
      return;
    }

    try {
      const formattedDate = format(values.date, "yyyy-MM-dd");
      const tables = await tableApi.getAvailableTables(
        locationId,
        formattedDate,
        values.time,
        parseInt(values.guests)
      );
      
      setAvailableTables(tables);
      setStep(2);
      
      if (tables.length === 0) {
        toast.error("No tables available for the selected time and party size");
      }
    } catch (error) {
      console.error("Error checking availability:", error);
      toast.error("Failed to check availability. Please try again.");
    }
  };

  const onSubmitReservation = async (values: z.infer<typeof formSchema>) => {
    if (!user) {
      toast.error("Please sign in to make a reservation");
      return;
    }

    if (!values.tableId && availableTables.length > 0) {
      toast.error("Please select a table");
      return;
    }

    try {
      const reservation = await createReservation({
        user_id: user.id,
        restaurant_location_id: locationId,
        table_id: values.tableId,
        reservation_date: format(values.date, "yyyy-MM-dd"),
        reservation_time: values.time,
        party_size: parseInt(values.guests),
        special_requests: values.specialRequests,
        status: "pending",
      });

      if (reservation && 'id' in reservation) {
        toast.success("Reservation submitted successfully!");
        navigate(`/reservations/${reservation.id}`);
      } else {
        toast.error("Failed to create reservation");
      }
    } catch (error) {
      console.error("Error creating reservation:", error);
      toast.error("An error occurred while creating your reservation");
    }
  };

  return (
    <div className={cn("w-full space-y-6", className)}>
      {!user && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Authentication Required</AlertTitle>
          <AlertDescription>
            Please sign in to make a reservation.
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={`step-${step}`} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="step-1" disabled={step !== 1} onClick={() => setStep(1)}>
            Date & Time
          </TabsTrigger>
          <TabsTrigger value="step-2" disabled={step !== 2} onClick={() => step === 2 ? setStep(2) : null}>
            Confirm Details
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Form {...form}>
        {step === 1 && (
          <form onSubmit={form.handleSubmit(onCheckAvailability)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "w-full pl-3 text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date < new Date() || date > new Date(new Date().setMonth(new Date().getMonth() + 3))
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {timeOptions.map((time) => (
                          <SelectItem key={time} value={time}>
                            {time}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="guests"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Number of Guests</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select number of guests" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {guestOptions.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option} {parseInt(option) === 1 ? "person" : "people"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button type="submit" className="w-full" disabled={!user || formState.isSubmitting}>
              {formState.isSubmitting ? "Checking availability..." : "Check Availability"}
            </Button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={form.handleSubmit(onSubmitReservation)} className="space-y-6">
            {availableTables.length > 0 ? (
              <>
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="tableId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Select Table</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a table" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {availableTables.map((table) => (
                              <SelectItem key={table.id} value={table.id}>
                                Table {table.table_number} ({table.section || 'Main Area'}) - Seats up to {table.capacity}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="specialRequests"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Special Requests (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Any special accommodations, requests, or dietary needs?"
                            className="resize-none"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Separator />

                <ConfirmReservationStep
                  date={form.getValues().date}
                  time={form.getValues().time}
                  guests={form.getValues().guests}
                  availableTables={availableTables}
                  selectedTable={form.getValues().tableId || null}
                  specialRequests={form.getValues().specialRequests || ""}
                  depositAmount={depositAmount}
                  restaurantName={restaurantName}
                />

                <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(1)}
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1"
                    disabled={formState.isSubmitting}
                  >
                    {formState.isSubmitting ? "Completing booking..." : "Complete Booking"}
                  </Button>
                </div>
              </>
            ) : (
              <div className="text-center py-6 space-y-4">
                <p>No tables available for the selected time and party size.</p>
                <Button type="button" variant="outline" onClick={() => setStep(1)}>
                  Try Different Time
                </Button>
              </div>
            )}
          </form>
        )}
      </Form>
    </div>
  );
}
