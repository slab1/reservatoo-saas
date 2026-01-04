import { useState, Dispatch, SetStateAction } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Upload, MapPin, Clock, Users, Star } from "lucide-react";

type RestaurantRegistrationFormProps = {
  onSuccess: () => void;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  setCurrentStep: React.Dispatch<React.SetStateAction<number>>;
};

const cuisineTypes = [
  "American", "Italian", "Chinese", "Japanese", "Mexican", "Indian", "Thai", "French",
  "Mediterranean", "Greek", "Korean", "Vietnamese", "Spanish", "Middle Eastern", "Other"
];

const featureOptions = [
  "Outdoor Seating", "Delivery", "Takeout", "Bar", "Live Music", "Private Dining",
  "Wheelchair Accessible", "Pet Friendly", "WiFi", "Parking", "Catering", "Brunch"
];

const daysOfWeek = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const countries = [
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "GB", name: "United Kingdom" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "IT", name: "Italy" },
  { code: "ES", name: "Spain" },
  { code: "NL", name: "Netherlands" },
  { code: "BE", name: "Belgium" },
  { code: "NG", name: "Nigeria" },
  { code: "ZA", name: "South Africa" },
  { code: "KE", name: "Kenya" },
  { code: "GH", name: "Ghana" },
  { code: "IN", name: "India" },
  { code: "JP", name: "Japan" },
  { code: "CN", name: "China" },
  { code: "KR", name: "South Korea" },
  { code: "SG", name: "Singapore" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "BR", name: "Brazil" },
  { code: "MX", name: "Mexico" },
  { code: "AR", name: "Argentina" },
  { code: "CL", name: "Chile" },
  { code: "NZ", name: "New Zealand" },
  { code: "IE", name: "Ireland" },
  { code: "PT", name: "Portugal" },
  { code: "SE", name: "Sweden" },
  { code: "NO", name: "Norway" },
  { code: "DK", name: "Denmark" },
  { code: "FI", name: "Finland" },
  { code: "PL", name: "Poland" },
  { code: "AT", name: "Austria" },
  { code: "CH", name: "Switzerland" },
  { code: "MY", name: "Malaysia" },
  { code: "TH", name: "Thailand" },
  { code: "PH", name: "Philippines" },
  { code: "ID", name: "Indonesia" },
];

const locationSchema = z.object({
  country: z.string().min(2, "Country is required"),
  address: z.string().min(5, "Please provide a complete address"),
  city: z.string().min(2, "City is required"),
  state: z.string().optional().or(z.literal("")),
  postalCode: z.string().optional().or(z.literal("")),
  phone: z.string().min(6, "Valid phone number is required"),
  email: z.string().email("Valid email is required"),
  website: z.string().url("Please enter a valid website URL").optional().or(z.literal("")),
  operatingHours: z.object({
    monday: z.object({ open: z.string(), close: z.string(), closed: z.boolean().optional() }),
    tuesday: z.object({ open: z.string(), close: z.string(), closed: z.boolean().optional() }),
    wednesday: z.object({ open: z.string(), close: z.string(), closed: z.boolean().optional() }),
    thursday: z.object({ open: z.string(), close: z.string(), closed: z.boolean().optional() }),
    friday: z.object({ open: z.string(), close: z.string(), closed: z.boolean().optional() }),
    saturday: z.object({ open: z.string(), close: z.string(), closed: z.boolean().optional() }),
    sunday: z.object({ open: z.string(), close: z.string(), closed: z.boolean().optional() }),
  }),
});

const registrationSchema = z.object({
  restaurantName: z.string().min(2, "Restaurant name must be at least 2 characters"),
  cuisine: z.string().min(1, "Please select a cuisine type"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  capacity: z.number().min(1, "Capacity must be at least 1"),
  priceRange: z.enum(["$", "$$", "$$$", "$$$$"]),
  features: z.array(z.string()).min(1, "Please select at least one feature"),
  locations: z.array(locationSchema).min(1, "At least one location is required"),
  marketingOptIn: z.boolean(),
  termsAccepted: z.boolean().refine(val => val, "You must accept the terms and conditions"),
});

type RegistrationFormData = z.infer<typeof registrationSchema>;
type LocationFormData = z.infer<typeof locationSchema>;

// Subcomponent for rendering all fields for a single location
function LocationFields({ idx, form, daysOfWeek }: {
  idx: number;
  form: ReturnType<typeof useForm<RegistrationFormData>>;
  defaultOperatingHours: Record<string, { open: string; close: string }>;
  daysOfWeek: string[];
}) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name={`locations.${idx}.country` as const}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Country</FormLabel>
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.code} value={country.code}>
                      {country.name}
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
          name={`locations.${idx}.address` as const}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Street Address</FormLabel>
              <FormControl>
                <Input placeholder="123 Main Street" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={`locations.${idx}.city` as const}
          render={({ field }) => (
            <FormItem>
              <FormLabel>City</FormLabel>
              <FormControl>
                <Input placeholder="London, Lagos, Toronto..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={`locations.${idx}.state` as const}
          render={({ field }) => (
            <FormItem>
              <FormLabel>State / Province / Region (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. California, Ontario, Lagos..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={`locations.${idx}.postalCode` as const}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Postal Code (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. 10001, SW1A 1AA..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={`locations.${idx}.phone` as const}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone Number</FormLabel>
              <FormControl>
                <Input placeholder="(555) 123-4567" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={`locations.${idx}.email` as const}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="restaurant@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={`locations.${idx}.website` as const}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Website (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="https://www.yourrestaurant.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <div className="mt-4">
        <h4 className="font-medium mb-2">Operating Hours</h4>
        {daysOfWeek.map((day) => (
          <div key={day} className="grid grid-cols-4 gap-4 items-center mb-2">
            <label className="capitalize font-medium">{day}</label>
            <FormField
              control={form.control}
              name={`locations.${idx}.operatingHours.${day as "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday"}.open` as const}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      type="time"
                      {...field}
                      value={typeof field.value === "string" ? field.value : ""}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`locations.${idx}.operatingHours.${day as "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday"}.close` as const}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input type="time" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name={`locations.${idx}.operatingHours.${day as "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday"}.closed` as const}
              render={({ field }) => (
                <FormItem className="flex items-center space-x-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <label className="text-sm">Closed</label>
                </FormItem>
              )}
            />
          </div>
        ))}
      </div>
    </>
  );
}

export function RestaurantRegistrationForm({
  onSuccess,
  setLoading,
  setCurrentStep,
}: RestaurantRegistrationFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentStep, setCurrentStepLocal] = useState(1);
  const { toast } = useToast();
  const { user } = useAuth();
  
  const defaultOperatingHours = {
    monday: { open: "09:00", close: "21:00" },
    tuesday: { open: "09:00", close: "21:00" },
    wednesday: { open: "09:00", close: "21:00" },
    thursday: { open: "09:00", close: "21:00" },
    friday: { open: "09:00", close: "22:00" },
    saturday: { open: "09:00", close: "22:00" },
    sunday: { open: "10:00", close: "20:00" },
  };

  const form = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      features: [],
      marketingOptIn: true,
      termsAccepted: false,
      locations: [
        {
          country: "",
          address: "",
          city: "",
          state: "",
          postalCode: "",
          phone: "",
          email: "",
          website: "",
          operatingHours: defaultOperatingHours,
        },
      ],
    },
  });

  const onSubmit = async (data: RegistrationFormData) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to register your restaurant.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Create restaurant
      const { data: restaurant, error: restaurantError } = await (supabase as any)
        .from("restaurants")
        .insert({
          name: data.restaurantName,
          cuisine: data.cuisine,
          description: data.description,
          price: data.priceRange,
          features: data.features.join(", "),
          admin_id: user.id,
        })
        .select()
        .single();

      if (restaurantError) throw restaurantError;

      // Create restaurant locations (multiple)
      const locationsToInsert = data.locations.map((loc) => ({
        restaurant_id: restaurant.id,
        country: loc.country,
        address: { street: loc.address, city: loc.city, state: loc.state, zip: loc.postalCode },
        city: loc.city,
        state: loc.state || null,
        zip: loc.postalCode || null,
        phone: loc.phone,
        email: loc.email,
        operating_hours: loc.operatingHours,
      }));
      const { error: locationError } = await supabase
        .from("restaurant_locations")
        .insert(locationsToInsert);

      if (locationError) throw locationError;

      // Create marketing opt-in record if user opted in (for all location emails)
      if (data.marketingOptIn) {
        const marketingInserts = data.locations.map((loc) => ({
          restaurant_id: restaurant.id,
          email: loc.email,
          subscribed_at: new Date().toISOString(),
        }));
        await supabase.from("marketing_subscribers").insert(marketingInserts);
      }

      toast({
        title: "Registration Successful!",
        description: "Your restaurant has been registered. We'll review your application and get back to you soon.",
      });

      form.reset();
      setCurrentStepLocal(1);
    } catch (error) {
      console.error("Registration error:", error);
      toast({
        title: "Registration Failed",
        description: "There was an error registering your restaurant. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = () => setCurrentStepLocal(prev => Math.min(prev + 1, 4));
  const prevStep = () => setCurrentStepLocal(prev => Math.max(prev - 1, 1));

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-6 w-6" />
            Register Your Restaurant
          </CardTitle>
          <CardDescription>
            Join our platform and start reaching more customers today
          </CardDescription>
          <div className="flex gap-2 mt-4">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-2 flex-1 rounded ${
                  step <= currentStep ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>
        </CardHeader>

        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {currentStep === 1 && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold">Basic Information</h3>
                  
                  <FormField
                    control={form.control}
                    name="restaurantName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Restaurant Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter your restaurant name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="cuisine"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cuisine Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select cuisine type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {cuisineTypes.map((cuisine) => (
                              <SelectItem key={cuisine} value={cuisine}>
                                {cuisine}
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
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Tell us about your restaurant..."
                            className="min-h-[100px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="capacity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Seating Capacity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="50"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="priceRange"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Price Range</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select price range" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="$">$ - Budget friendly</SelectItem>
                              <SelectItem value="$$">$$ - Moderate</SelectItem>
                              <SelectItem value="$$$">$$$ - Upscale</SelectItem>
                              <SelectItem value="$$$$">$$$$ - Fine dining</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Location(s) & Contact
                  </h3>
                  <FormField
                    control={form.control}
                    name="locations"
                    render={({ field }) => (
                      <FormItem>
                        <div className="space-y-8">
                          {field.value.map((_: LocationFormData, idx: number) => (
                            <div key={idx} className="border rounded-lg p-4 relative bg-muted/30">
                              <div className="absolute top-2 right-2">
                                {field.value.length > 1 && (
                                  <Button type="button" size="sm" variant="destructive" onClick={() => {
                                    const updated = field.value.filter((_: LocationFormData, i: number) => i !== idx);
                                    field.onChange(updated);
                                  }}>Remove</Button>
                                )}
                              </div>
                              <LocationFields idx={idx} form={form} defaultOperatingHours={defaultOperatingHours} daysOfWeek={daysOfWeek} />
                            </div>
                          ))}
                        </div>
                        <Button
                          type="button"
                          variant="secondary"
                          className="mt-4"
                          onClick={() => {
                            field.onChange([
                              ...field.value,
                              {
                                country: "",
                                address: "",
                                city: "",
                                state: "",
                                postalCode: "",
                                phone: "",
                                email: "",
                                website: "",
                                operatingHours: defaultOperatingHours,
                              },
                            ]);
                          }}
                        >
                          Add Location
                        </Button>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Restaurant Features
                  </h3>
                  <FormField
                    control={form.control}
                    name="features"
                    render={() => (
                      <FormItem>
                        <FormLabel>Restaurant Features</FormLabel>
                        <div className="grid grid-cols-3 gap-4">
                          {featureOptions.map((feature) => (
                            <FormField
                              key={feature}
                              control={form.control}
                              name="features"
                              render={({ field }) => (
                                <FormItem className="flex items-center space-x-2">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(feature)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, feature])
                                          : field.onChange(
                                              field.value?.filter((value) => value !== feature)
                                            );
                                      }}
                                    />
                                  </FormControl>
                                  <label className="text-sm">{feature}</label>
                                </FormItem>
                              )}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {currentStep === 4 && (
                <div className="space-y-6">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Star className="h-5 w-5" />
                    Final Steps
                  </h3>

                  <FormField
                    control={form.control}
                    name="marketingOptIn"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Subscribe to marketing updates
                          </FormLabel>
                          <p className="text-sm text-muted-foreground">
                            Receive tips, promotions, and updates to help grow your business
                          </p>
                        </div>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="termsAccepted"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            I accept the terms and conditions
                          </FormLabel>
                          <p className="text-sm text-muted-foreground">
                            By registering, you agree to our terms of service and privacy policy
                          </p>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="bg-muted p-4 rounded-lg">
                    <h4 className="font-medium mb-2">What happens next?</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• We'll review your application within 24-48 hours</li>
                      <li>• You'll receive an email confirmation once approved</li>
                      <li>• Access to your restaurant dashboard will be granted</li>
                      <li>• Start managing reservations and building your online presence</li>
                    </ul>
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-6">
                {currentStep > 1 && (
                  <Button type="button" variant="outline" onClick={prevStep}>
                    Previous
                  </Button>
                )}
                
                {currentStep < 4 ? (
                  <Button type="button" onClick={nextStep} className="ml-auto">
                    Next
                  </Button>
                ) : (
                  <Button type="submit" disabled={isSubmitting} className="ml-auto">
                    {isSubmitting ? "Registering..." : "Register Restaurant"}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
