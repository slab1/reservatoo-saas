
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Restaurant } from "@/api/types";
import { useAuth } from "@/hooks/use-auth";
import restaurantApi from "@/api/restaurant";
import { Check, Loader2 } from "lucide-react";

const restaurantFormSchema = z.object({
  name: z.string().min(2, { message: "Restaurant name must be at least 2 characters." }),
  description: z.string().optional(),
  cuisine: z.string().min(1, { message: "Please select a cuisine type." }),
  price: z.string().min(1, { message: "Please select a price range." }),
  image_url: z.string().url({ message: "Please enter a valid URL for the image." }).optional().or(z.literal("")),
  features: z.string().optional(),
  opening_hours: z.string().optional(),
});

type RestaurantFormValues = z.infer<typeof restaurantFormSchema>;

interface RestaurantProfileEditorProps {
  restaurant: Restaurant;
  onUpdate?: () => void;
}

// Available cuisine types
const cuisineTypes = [
  "American", "Italian", "Chinese", "Mexican", "Japanese", 
  "Indian", "French", "Thai", "Mediterranean", "Greek",
  "Spanish", "Korean", "Vietnamese", "Middle Eastern", "Fusion"
];

export function RestaurantProfileEditor({ restaurant, onUpdate }: RestaurantProfileEditorProps) {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<RestaurantFormValues>({
    resolver: zodResolver(restaurantFormSchema),
    defaultValues: {
      name: restaurant?.name || "",
      description: restaurant?.description || "",
      cuisine: restaurant?.cuisine || "",
      price: restaurant?.price || "",
      image_url: restaurant?.image_url || "",
      features: restaurant?.features ? 
        (typeof restaurant.features === 'string' ? restaurant.features : JSON.stringify(restaurant.features)) 
        : "",
      opening_hours: restaurant?.opening_hours ? JSON.stringify(restaurant.opening_hours) : "",
    },
  });

  async function onSubmit(data: RestaurantFormValues) {
    if (!user) {
      toast.error("You need to be logged in to update your restaurant");
      return;
    }

    setIsSubmitting(true);

    try {
      // Parse features from string to JSON if necessary
      let featuresData = undefined;
      if (data.features) {
        try {
          // Check if it's already a JSON string
          featuresData = JSON.parse(data.features);
        } catch {
          // If it's not a JSON string, store it as a regular string
          featuresData = data.features;
        }
      }

      // Parse opening hours from string to JSON if necessary
      let openingHoursData = undefined;
      if (data.opening_hours) {
        try {
          openingHoursData = JSON.parse(data.opening_hours);
        } catch {
          openingHoursData = data.opening_hours;
        }
      }

      await restaurantApi.update(restaurant.id, {
        name: data.name,
        description: data.description || null,
        cuisine: data.cuisine,
        price: data.price,
        image_url: data.image_url || null,
        features: featuresData,
        opening_hours: openingHoursData,
      });

      toast.success("Restaurant updated successfully");
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      console.error("Error updating restaurant:", error);
      toast.error("Failed to update restaurant. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Function to handle auto-save of individual fields
  const handleAutoSave = async (field: keyof RestaurantFormValues, value: string) => {
    if (!user || !restaurant) return;
    
    setIsSaving(true);
    
    try {
      let updateData: any = { [field]: value };
      
      if (field === "features") {
        try {
          updateData.features = JSON.parse(value);
        } catch {
          updateData.features = value;
        }
      }
      
      if (field === "opening_hours") {
        try {
          updateData.opening_hours = JSON.parse(value);
        } catch {
          updateData.opening_hours = value;
        }
      }
      
      await restaurantApi.update(restaurant.id, updateData);
      toast.success(`${field.charAt(0).toUpperCase() + field.slice(1)} updated`);
      
      if (onUpdate) {
        onUpdate();
      }
    } catch (error) {
      console.error(`Error updating ${field}:`, error);
      toast.error(`Failed to update ${field}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Restaurant Name</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input 
                          placeholder="Enter restaurant name" 
                          {...field} 
                          onBlur={() => {
                            if (field.value !== restaurant?.name) {
                              handleAutoSave("name", field.value);
                            }
                          }}
                        />
                        {isSaving && field.name === "name" && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <Loader2 className="animate-spin h-4 w-4 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="image_url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Restaurant Image URL</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input 
                          placeholder="https://example.com/image.jpg" 
                          {...field} 
                          onBlur={() => {
                            if (field.value !== restaurant?.image_url) {
                              handleAutoSave("image_url", field.value);
                            }
                          }}
                        />
                        {isSaving && field.name === "image_url" && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <Loader2 className="animate-spin h-4 w-4 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormDescription>
                      Enter a URL for your restaurant's main image
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Textarea 
                        placeholder="Describe your restaurant..." 
                        className="h-24" 
                        {...field} 
                        onBlur={() => {
                          if (field.value !== restaurant?.description) {
                            handleAutoSave("description", field.value);
                          }
                        }}
                      />
                      {isSaving && field.name === "description" && (
                        <div className="absolute right-3 top-3">
                          <Loader2 className="animate-spin h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormDescription>
                    A brief description of your restaurant to attract customers
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="cuisine"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cuisine Type</FormLabel>
                    <Select 
                      value={field.value} 
                      onValueChange={(value) => {
                        field.onChange(value);
                        handleAutoSave("cuisine", value);
                      }}
                    >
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
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price Range</FormLabel>
                    <Select 
                      value={field.value} 
                      onValueChange={(value) => {
                        field.onChange(value);
                        handleAutoSave("price", value);
                      }}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select price range" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="$">$ (Inexpensive)</SelectItem>
                        <SelectItem value="$$">$$ (Moderate)</SelectItem>
                        <SelectItem value="$$$">$$$ (Expensive)</SelectItem>
                        <SelectItem value="$$$$">$$$$ (Very Expensive)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="features"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Restaurant Features</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Textarea 
                        placeholder='["Outdoor Seating", "Live Music", "Pet Friendly"]' 
                        className="h-20 font-mono text-sm" 
                        {...field} 
                        onBlur={() => {
                          if (field.value !== (typeof restaurant.features === 'string' ? 
                              restaurant.features : 
                              JSON.stringify(restaurant.features))) {
                            handleAutoSave("features", field.value);
                          }
                        }}
                      />
                      {isSaving && field.name === "features" && (
                        <div className="absolute right-3 top-3">
                          <Loader2 className="animate-spin h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormDescription>
                    Enter features as a JSON array or plain text
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="opening_hours"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Opening Hours</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Textarea 
                        placeholder='{"Monday": "9:00-22:00", "Tuesday": "9:00-22:00"}' 
                        className="h-24 font-mono text-sm" 
                        {...field} 
                        onBlur={() => {
                          if (field.value !== (restaurant.opening_hours ? 
                              JSON.stringify(restaurant.opening_hours) : 
                              "")) {
                            handleAutoSave("opening_hours", field.value);
                          }
                        }}
                      />
                      {isSaving && field.name === "opening_hours" && (
                        <div className="absolute right-3 top-3">
                          <Loader2 className="animate-spin h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormDescription>
                    Enter opening hours as a JSON object mapping days to hours
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end">
              {isSubmitting ? (
                <Button disabled>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Changes
                </Button>
              ) : (
                <Button type="submit">
                  <Check className="mr-2 h-4 w-4" />
                  Save All Changes
                </Button>
              )}
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
