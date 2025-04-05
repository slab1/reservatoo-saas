
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { ClockIcon } from "lucide-react";
import { waitlistApi, WaitlistEntry } from "@/api/waitlist"; 

const waitlistFormSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  phone: z.string().min(10, { message: "Please enter a valid phone number." }),
  partySize: z.string().refine((val) => !isNaN(Number(val)), { message: "Party size must be a number." }),
  specialRequests: z.string().optional(),
});

type WaitlistFormValues = z.infer<typeof waitlistFormSchema>;

interface WaitlistFormProps {
  restaurantId: string;
  restaurantName: string;
  onSuccess?: () => void;
}

export function WaitlistForm({ restaurantId, restaurantName, onSuccess }: WaitlistFormProps) {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [estimatedWait, setEstimatedWait] = useState<number | null>(null);

  const getUserName = () => {
    if (user?.name) return user.name;
    if (user?.first_name || user?.last_name) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim();
    }
    return "";
  };

  const form = useForm<WaitlistFormValues>({
    resolver: zodResolver(waitlistFormSchema),
    defaultValues: {
      name: getUserName(),
      phone: "",
      partySize: "2",
      specialRequests: "",
    },
  });

  async function onSubmit(data: WaitlistFormValues) {
    setIsSubmitting(true);
    
    try {
      // Calculate estimated wait time (in a real app, this would be based on current queue length)
      const waitTime = Math.floor(Math.random() * 30) + 15; // Random wait time between 15-45 minutes
      
      // Create the waitlist entry
      const waitlistEntry: Omit<WaitlistEntry, 'status' | 'created_at' | 'updated_at'> = {
        restaurant_id: restaurantId,
        name: data.name,
        phone: data.phone,
        party_size: parseInt(data.partySize),
        special_requests: data.specialRequests,
        estimated_wait_time: waitTime,
        user_id: user?.id
      };
      
      await waitlistApi.addToWaitlist(waitlistEntry);
      
      setEstimatedWait(waitTime);
      toast.success("You've been added to the waitlist!");
      
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error("Error joining waitlist:", error);
      toast.error("Failed to join waitlist. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Join the Waitlist</CardTitle>
        <CardDescription>
          No reservation? Join our waitlist and we'll text you when your table is ready.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {estimatedWait ? (
          <div className="text-center py-4 space-y-4">
            <ClockIcon className="h-12 w-12 text-primary mx-auto" />
            <div>
              <h3 className="text-lg font-medium">You're on the waitlist!</h3>
              <p className="text-muted-foreground">Estimated wait time: {estimatedWait} minutes</p>
            </div>
            <div className="bg-muted p-4 rounded-lg text-sm">
              <p>We'll text you at {form.getValues("phone")} when your table is ready.</p>
            </div>
            <Button variant="outline" className="mt-4" onClick={() => setEstimatedWait(null)}>
              Join Another Waitlist
            </Button>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter your full name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="(555) 123-4567" {...field} />
                    </FormControl>
                    <FormDescription>
                      We'll text you when your table is ready.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="partySize"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Party Size</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select party size" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((size) => (
                          <SelectItem key={size} value={size.toString()}>
                            {size} {size === 1 ? "person" : "people"}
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
                    <FormLabel>Special Requests</FormLabel>
                    <FormControl>
                      <Input placeholder="Any special requirements?" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Joining Waitlist..." : "Join Waitlist"}
              </Button>
            </form>
          </Form>
        )}
      </CardContent>
      <CardFooter className="bg-muted/50 flex-col items-start text-xs text-muted-foreground">
        <p>Average wait times may vary based on current restaurant capacity.</p>
        <p className="mt-1">By joining the waitlist, you agree to receive SMS notifications.</p>
      </CardFooter>
    </Card>
  );
}
