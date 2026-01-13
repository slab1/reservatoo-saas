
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
import { Check, Loader2, Info } from "lucide-react";
import { CUISINE_TYPES, FEATURE_OPTIONS, DEFAULT_OPERATING_HOURS } from "@/api/restaurant/constants";
import { OperatingHoursEditor } from "./OperatingHoursEditor";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const restaurantFormSchema = z.object({
  name: z.string().min(2, { message: "Restaurant name must be at least 2 characters." }),
  description: z.string().optional(),
  cuisine: z.string().min(1, { message: "Please select a cuisine type." }),
  price: z.string().min(1, { message: "Please select a price range." }),
  image_url: z.string().url({ message: "Please enter a valid URL for the image." }).optional().or(z.literal("")),
  features: z.array(z.string()).default([]),
  opening_hours: z.record(z.any()).optional(),
});

type RestaurantFormValues = z.infer<typeof restaurantFormSchema>;

interface RestaurantProfileEditorProps {
  restaurant: Restaurant;
  onUpdate?: () => void;
}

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
      features: Array.isArray(restaurant?.features) 
        ? restaurant.features 
        : (typeof restaurant?.features === 'string' 
            ? restaurant.features.split(',').map(f => f.trim()).filter(Boolean)
            : []),
      opening_hours: (restaurant?.opening_hours as any) || DEFAULT_OPERATING_HOURS,
    },
  });

  async function onSubmit(data: RestaurantFormValues) {
    if (!user) {
      toast.error("You need to be logged in to update your restaurant");
      return;
    }

    setIsSubmitting(true);

    try {
      await restaurantApi.update(restaurant.id, {
        name: data.name,
        description: data.description || null,
        cuisine: data.cuisine,
        price: data.price,
        image_url: data.image_url || null,
        features: data.features,jion('.'),
        opening_hours: data.opening_hours,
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
  const handleAutoSave = async (field: keyof RestaurantFormValues, value: any) => {
    if (!user || !restaurant) return;
    
    setIsSaving(true);
    
    try {
      await restaurantApi.update(restaurant.id, { [field]: value });
      toast.success(`${field.charAt(0).toUpperCase() + field.slice(1).replace('_', ' ')} updated`);
      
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
                        {CUISINE_TYPES.map((cuisine) => (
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
              render={() => (
                <FormItem>
                  <div className="flex items-center gap-2 mb-2">
                    <FormLabel>Restaurant Features</FormLabel>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Select all features that apply to your restaurant</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4 border rounded-md bg-muted/10">
                    {FEATURE_OPTIONS.map((feature) => (
                      <FormField
                        key={feature}
                        control={form.control}
                        name="features"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2 space-y-0">
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes(feature)}
                                onCheckedChange={(checked) => {
                                  const updatedFeatures = checked
                                    ? [...field.value, feature]
                                    : field.value?.filter((value) => value !== feature);
                                  field.onChange(updatedFeatures);
                                  handleAutoSave("features", updatedFeatures);
                                }}
                              />
                            </FormControl>
                            <FormLabel className="text-sm font-normal cursor-pointer">
                              {feature}
                            </FormLabel>
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="opening_hours"
              render={({ field }) => (
                <FormItem className="border rounded-md p-6 bg-muted/5">
                  <FormLabel className="text-base">Operating Hours</FormLabel>
                  <FormDescription className="mb-4">
                    Set your restaurant's weekly schedule.
                  </FormDescription>
                  <FormControl>
                    <OperatingHoursEditor 
                      value={field.value as any} 
                      onChange={(newValue) => {
                        field.onChange(newValue);
                        // We don't auto-save hours on every change to avoid too many requests
                      }}
                    />
                  </FormControl>
                  <div className="mt-4 flex justify-end">
                    <Button 
                      type="button" 
                      variant="secondary" 
                      size="sm"
                      onClick={() => handleAutoSave("opening_hours", field.value)}
                    >
                      Save Schedule
                    </Button>
                  </div>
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
