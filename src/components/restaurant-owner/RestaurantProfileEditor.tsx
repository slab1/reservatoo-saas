
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { toast } from "sonner";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant";
import { Loader2, Save, Image as ImageIcon, Utensils, MapPin, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface RestaurantProfileEditorProps {
  restaurant: Restaurant;
  onUpdate?: () => void;
}

const profileFormSchema = z.object({
  name: z.string().min(2, "Restaurant name must be at least 2 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  cuisine: z.string().min(2, "Cuisine type is required"),
  price: z.string().min(1, "Price range is required"),
  image_url: z.string().url("Please enter a valid URL").or(z.string().length(0)),
  features: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export function RestaurantProfileEditor({ restaurant, onUpdate }: RestaurantProfileEditorProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("general");
  
  // Parse features from string to array
  const parseFeatures = (featuresStr?: string): string[] => {
    try {
      if (!featuresStr) return [];
      
      if (typeof featuresStr === 'string') {
        if (featuresStr.startsWith('[') || featuresStr.startsWith('{')) {
          return JSON.parse(featuresStr);
        }
        return featuresStr.split(',').map(feature => feature.trim());
      }
      
      return [];
    } catch (e) {
      return featuresStr ? [featuresStr] : [];
    }
  };

  // Transform array back to string for storage
  const stringifyFeatures = (features: string[]): string => {
    return JSON.stringify(features);
  };
  
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: restaurant.name || '',
      description: restaurant.description || '',
      cuisine: restaurant.cuisine || '',
      price: restaurant.price || '$',
      image_url: restaurant.image_url || '',
      features: typeof restaurant.features === 'string' 
        ? restaurant.features 
        : restaurant.features 
          ? JSON.stringify(restaurant.features) 
          : '',
    }
  });
  
  const [featuresArray, setFeaturesArray] = useState<string[]>(
    parseFeatures(form.getValues().features)
  );
  const [newFeature, setNewFeature] = useState('');

  const addFeature = () => {
    if (newFeature.trim()) {
      const updated = [...featuresArray, newFeature.trim()];
      setFeaturesArray(updated);
      form.setValue('features', stringifyFeatures(updated));
      setNewFeature('');
    }
  };

  const removeFeature = (index: number) => {
    const updated = featuresArray.filter((_, i) => i !== index);
    setFeaturesArray(updated);
    form.setValue('features', stringifyFeatures(updated));
  };

  const onSubmit = async (data: ProfileFormValues) => {
    setIsSubmitting(true);
    
    try {
      await restaurantApi.update(restaurant.id, {
        ...data,
        features: stringifyFeatures(featuresArray)
      });
      
      toast.success("Restaurant profile updated successfully");
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Error updating restaurant profile:", error);
      toast.error("Failed to update restaurant profile");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Restaurant Profile</CardTitle>
        <CardDescription>Customize your restaurant's information and appearance</CardDescription>
      </CardHeader>
      
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="px-6">
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="general" className="flex items-center gap-1.5">
              <Utensils className="h-4 w-4" /> General
            </TabsTrigger>
            <TabsTrigger value="features" className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" /> Features
            </TabsTrigger>
            <TabsTrigger value="photos" className="flex items-center gap-1.5">
              <ImageIcon className="h-4 w-4" /> Photos
            </TabsTrigger>
          </TabsList>
        </div>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="pt-6">
              <TabsContent value="general" className="space-y-4 mt-0">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Restaurant Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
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
                        <Textarea rows={4} {...field} />
                      </FormControl>
                      <FormDescription>
                        Describe your restaurant, cuisine, and unique aspects.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="cuisine"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cuisine Type</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select cuisine" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {['Italian', 'Japanese', 'Mexican', 'Indian', 'Thai', 'American', 
                              'Chinese', 'Mediterranean', 'French', 'Greek', 'Korean', 'Spanish', 
                              'Vietnamese', 'Other'].map((cuisine) => (
                              <SelectItem key={cuisine} value={cuisine.toLowerCase()}>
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
                        <Select value={field.value} onValueChange={field.onChange}>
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
                  name="image_url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Featured Image URL</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="https://..." />
                      </FormControl>
                      <FormDescription>
                        Provide a link to your restaurant's main image
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {field.value && (
                  <div className="mt-2 rounded-md overflow-hidden border h-40">
                    <img 
                      src={field.value} 
                      alt="Restaurant preview" 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "https://placehold.co/600x400?text=Invalid+Image+URL";
                      }}
                    />
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="features" className="mt-0">
                <div className="space-y-6">
                  <div>
                    <FormLabel className="text-base">Restaurant Features</FormLabel>
                    <FormDescription>
                      Add features and amenities your restaurant offers
                    </FormDescription>
                    
                    <div className="mt-3 flex flex-wrap gap-2">
                      {featuresArray.map((feature, index) => (
                        <Badge key={index} variant="secondary" className="py-1.5">
                          {feature}
                          <button 
                            type="button"
                            className="ml-1 text-muted-foreground hover:text-foreground"
                            onClick={() => removeFeature(index)}
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                      
                      {featuresArray.length === 0 && (
                        <p className="text-muted-foreground text-sm">No features added yet</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Input
                      value={newFeature}
                      onChange={(e) => setNewFeature(e.target.value)}
                      placeholder="e.g., Outdoor seating"
                      className="flex-1"
                    />
                    <Button type="button" onClick={addFeature}>
                      Add
                    </Button>
                  </div>
                  
                  <div className="bg-muted/30 p-4 rounded-lg">
                    <h3 className="font-medium mb-2">Common Features</h3>
                    <div className="flex flex-wrap gap-2">
                      {['Outdoor Seating', 'Wi-Fi', 'Pet Friendly', 'Live Music', 'Happy Hour', 
                        'Private Dining', 'Wheelchair Access', 'Parking Available', 'Vegetarian Options',
                        'Vegan Options', 'Gluten-Free Options', 'Full Bar', 'Wine List', 'Family Friendly'].map((feature) => (
                        <Button 
                          key={feature}
                          type="button"
                          variant="outline"
                          size="sm"
                          className="text-xs"
                          onClick={() => {
                            if (!featuresArray.includes(feature)) {
                              const updated = [...featuresArray, feature];
                              setFeaturesArray(updated);
                              form.setValue('features', stringifyFeatures(updated));
                            }
                          }}
                        >
                          + {feature}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="photos" className="mt-0">
                <div className="space-y-4">
                  <FormItem>
                    <FormLabel>Photo Gallery</FormLabel>
                    <FormDescription>
                      You can manage your restaurant photos in the gallery section
                    </FormDescription>
                    <div className="mt-4 border-2 border-dashed rounded-lg p-8 text-center">
                      <ImageIcon className="h-10 w-10 mx-auto text-muted-foreground/60" />
                      <p className="mt-2 text-sm text-muted-foreground">
                        Drag and drop photos or click to browse
                      </p>
                      <Button variant="secondary" className="mt-4">
                        Open Gallery Manager
                      </Button>
                    </div>
                  </FormItem>
                </div>
              </TabsContent>
            </CardContent>
            
            <CardFooter className="border-t bg-muted/30 flex justify-between">
              <Button variant="ghost" type="button">
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Tabs>
    </Card>
  );
}
