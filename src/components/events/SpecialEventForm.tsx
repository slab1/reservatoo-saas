
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const eventTypeOptions = [
  { value: "birthday", label: "Birthday Celebration" },
  { value: "anniversary", label: "Anniversary" },
  { value: "corporate", label: "Corporate Event" },
  { value: "wedding", label: "Wedding Reception" },
  { value: "graduation", label: "Graduation Party" },
  { value: "other", label: "Other" }
];

const formSchema = z.object({
  eventType: z.string({ required_error: "Please select an event type" }),
  eventDate: z.date({ required_error: "Please select a date" }),
  startTime: z.string({ required_error: "Please select a start time" }),
  endTime: z.string({ required_error: "Please select an end time" }),
  guestCount: z.string().refine(val => !isNaN(Number(val)) && Number(val) > 0, {
    message: "Guest count must be a positive number",
  }),
  contactName: z.string().min(2, { message: "Name must be at least 2 characters" }),
  contactEmail: z.string().email({ message: "Please enter a valid email" }),
  contactPhone: z.string().min(10, { message: "Please enter a valid phone number" }),
  specialRequests: z.string().optional(),
  budgetRange: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

interface SpecialEventFormProps {
  restaurantId: string;
  restaurantName: string;
  onSuccess?: () => void;
}

export function SpecialEventForm({ restaurantId, restaurantName, onSuccess }: SpecialEventFormProps) {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const defaultValues: Partial<FormValues> = {
    eventType: "",
    contactName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : "",
    contactEmail: user?.email || "",
    contactPhone: "",
    guestCount: "20",
    specialRequests: "",
    budgetRange: "",
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true);
    
    try {
      // In a real application, this would be an API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (user) {
        // For demonstration purposes, we'll simulate a database insert
        const { error } = await supabase.from("special_events").insert({
          restaurant_id: restaurantId,
          user_id: user.id,
          event_type: values.eventType,
          event_date: values.eventDate.toISOString(),
          start_time: values.startTime,
          end_time: values.endTime,
          guest_count: parseInt(values.guestCount),
          contact_name: values.contactName,
          contact_email: values.contactEmail,
          contact_phone: values.contactPhone,
          special_requests: values.specialRequests,
          budget_range: values.budgetRange,
          status: "pending"
        });
        
        if (error) throw error;
      }
      
      setSubmitted(true);
      
      toast.success("Event request submitted successfully!");
      
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error("Error submitting event request:", error);
      toast.error("Failed to submit event request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Generate time options from 8 AM to 11 PM in 30-minute intervals
  const timeOptions = () => {
    const times = [];
    for (let hour = 8; hour < 24; hour++) {
      const hourFormatted = hour % 12 === 0 ? 12 : hour % 12;
      const amPm = hour < 12 ? 'AM' : 'PM';
      
      times.push(`${hourFormatted}:00 ${amPm}`);
      if (hour < 23) {
        times.push(`${hourFormatted}:30 ${amPm}`);
      }
    }
    return times;
  };

  if (submitted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Event Request Submitted</CardTitle>
          <CardDescription>
            Thank you for your interest in hosting an event at {restaurantName}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-6">
          <div className="mb-4">
            <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <CalendarIcon className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-xl font-medium mb-2">We've received your request!</h3>
            <p className="text-muted-foreground">
              Our events team will review your request and contact you within 24-48 hours
              to discuss details and availability.
            </p>
          </div>
          <div className="bg-muted p-4 rounded-lg text-sm text-left">
            <div className="grid grid-cols-2 gap-2">
              <div className="text-muted-foreground">Event Type:</div>
              <div>{eventTypeOptions.find(o => o.value === form.getValues().eventType)?.label}</div>
              
              <div className="text-muted-foreground">Date:</div>
              <div>{form.getValues().eventDate ? format(form.getValues().eventDate, 'PPP') : 'N/A'}</div>
              
              <div className="text-muted-foreground">Time:</div>
              <div>{form.getValues().startTime} - {form.getValues().endTime}</div>
              
              <div className="text-muted-foreground">Guest Count:</div>
              <div>{form.getValues().guestCount} people</div>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button variant="outline" className="w-full" onClick={() => setSubmitted(false)}>
            Submit Another Request
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Book a Special Event</CardTitle>
        <CardDescription>
          Fill out this form to request space for your private event or celebration
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="eventType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Event Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select event type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {eventTypeOptions.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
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
                name="guestCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Number of Guests</FormLabel>
                    <FormControl>
                      <Input placeholder="0" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FormField
                control={form.control}
                name="eventDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Event Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn(
                              "pl-3 text-left font-normal",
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
                            date < new Date(new Date().setHours(0, 0, 0, 0)) ||
                            date > new Date(new Date().setMonth(new Date().getMonth() + 6))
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
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Time</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {timeOptions().map(time => (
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
                name="endTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Time</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select time" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {timeOptions().map(time => (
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
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FormField
                control={form.control}
                name="contactName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Your name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="contactEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder="your.email@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="contactPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input placeholder="(555) 123-4567" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="budgetRange"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Budget Range (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select budget range" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="$30-50">$30-50 per person</SelectItem>
                      <SelectItem value="$50-75">$50-75 per person</SelectItem>
                      <SelectItem value="$75-100">$75-100 per person</SelectItem>
                      <SelectItem value="$100+">$100+ per person</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    This helps us prepare appropriate menu options
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="specialRequests"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Special Requests</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Tell us about any specific requirements for your event..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Include details about decorations, AV requirements, dietary restrictions, etc.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit Request"}
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="bg-muted/50 text-xs text-muted-foreground flex-col items-start">
        <p>Our event coordinator will contact you within 24-48 hours to discuss details.</p>
        <p className="mt-1">Large events may require a deposit and signed contract.</p>
      </CardFooter>
    </Card>
  );
}
