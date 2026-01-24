import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import restaurantApi from "@/api/restaurant";
import { Restaurant } from "@/api/types";
import { Textarea } from "@/components/ui/textarea";
import { RestaurantGallery } from "./RestaurantGallery";
import { Image, Upload, Info } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { ensureStorageBuckets } from "@/integrations/supabase/setupStorage";
import { CUISINE_TYPES, FEATURE_OPTIONS, DEFAULT_OPERATING_HOURS } from "@/api/restaurant/constants";
import { Checkbox } from "@/components/ui/checkbox";
import { OperatingHoursEditor } from "../restaurant-owner/OperatingHoursEditor";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { OptimizedImage } from "@/components/ui/optimized-image";

interface RestaurantFormProps {
  restaurant?: Restaurant | null;
  onClose: () => void;
  onSubmit: () => void;
}

export function RestaurantForm({ restaurant, onClose, onSubmit }: RestaurantFormProps) {
  const [name, setName] = useState(restaurant?.name || "");
  const [description, setDescription] = useState(restaurant?.description || "");
  const [imageUrl, setImageUrl] = useState(restaurant?.image_url || "");
  const [cuisine, setCuisine] = useState(restaurant?.cuisine || "");
  const [price, setPrice] = useState(restaurant?.price || "$$");
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(
    Array.isArray(restaurant?.features) 
      ? restaurant.features 
      : (typeof restaurant?.features === 'string' 
          ? restaurant.features.split(',').map(f => f.trim()).filter(Boolean)
          : [])
  );
  const [openingHours, setOpeningHours] = useState<any>(
    restaurant?.opening_hours || DEFAULT_OPERATING_HOURS
  );
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected'>(restaurant?.status || 'pending');
  const [isActive, setIsActive] = useState(restaurant?.is_active ?? true);
  const [rating, setRating] = useState(restaurant?.rating?.toString() || "4.0");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(restaurant?.image_url || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    ensureStorageBuckets();
  }, []);

  const canManageGallery = user && (user.role === 'restaurant_manager' || user.role === 'system_admin' || user.role === 'superadmin');
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!name.trim()) {
      toast.error("Restaurant name is required");
      return;
    }
    
    if (!cuisine.trim()) {
      toast.error("Cuisine type is required");
      return;
    }

    setIsSubmitting(true);

    try {
      let finalImageUrl = imageUrl;
      
      if (imageFile) {
        await ensureStorageBuckets();
        
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;
        
        const { error: uploadError, data } = await supabase.storage
          .from('restaurant-images')
          .upload(filePath, imageFile, {
            cacheControl: '3600',
            upsert: true
          });
        
        if (uploadError) {
          console.error('Upload error:', uploadError);
          throw uploadError;
        }
        
        const { data: { publicUrl } } = supabase.storage
          .from('restaurant-images')
          .getPublicUrl(filePath);
        
        finalImageUrl = publicUrl;
      }

      const adminId = restaurant?.admin_id || (user?.id || "");

      const restaurantData = {
        name: name.trim(),
        description: description.trim() || "Great dining experience awaits you",
        image_url: finalImageUrl || "/placeholder.svg",
        cuisine: cuisine.trim(),
        price: price || "$$",
        features: selectedFeatures.join(','),
        rating: parseFloat(rating) || 4.0,
        admin_id: adminId,
        opening_hours: openingHours,
        status: status,
        is_active: isActive
      };

      if (restaurant) {
        await restaurantApi.update(restaurant.id, restaurantData);
        toast.success("Restaurant updated successfully");
      } else {
        await restaurantApi.create(restaurantData);
        toast.success("Restaurant created successfully");
      }
      onSubmit();
    } catch (error) {
      console.error("Error saving restaurant:", error);
      toast.error("Failed to save restaurant");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showGallery && restaurant) {
    return <RestaurantGallery restaurantId={restaurant.id} onClose={() => setShowGallery(false)} />;
  }

  return (
    <Card className="w-full max-w-2xl mx-auto my-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{restaurant ? "Edit Restaurant" : "Add New Restaurant"}</CardTitle>
        {restaurant && canManageGallery && (
          <Button 
            variant="outline" 
            onClick={() => setShowGallery(true)}
            className="flex items-center gap-2"
          >
            <Image className="h-4 w-4" />
            Manage Gallery
          </Button>
        )}
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Restaurant Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter restaurant name"
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="cuisine">Cuisine Type *</Label>
            <select 
              id="cuisine" 
              value={cuisine} 
              onChange={(e) => setCuisine(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select a cuisine</option>
              {CUISINE_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="price">Price Range</Label>
            <select 
              id="price" 
              value={price} 
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="$">$ - Budget friendly</option>
              <option value="$$">$$ - Moderate</option>
              <option value="$$$">$$$ - Upscale</option>
              <option value="$$$$">$$$$ - Fine dining</option>
            </select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="rating">Rating</Label>
            <Input
              id="rating"
              type="number"
              min="1"
              max="5"
              step="0.1"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              placeholder="4.0"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Approval Status</Label>
              <select 
                id="status" 
                value={status} 
                onChange={(e) => {
                  const newStatus = e.target.value as 'pending' | 'approved' | 'rejected';
                  setStatus(newStatus);
                  // Auto-sync is_active when status changes in form
                  if (newStatus === 'approved') setIsActive(true);
                  else if (newStatus === 'rejected') setIsActive(false);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            
            <div className="flex items-center space-x-2 pt-8">
              <Checkbox 
                id="isActive" 
                checked={isActive} 
                onCheckedChange={(checked) => setIsActive(checked === true)} 
              />
              <Label htmlFor="isActive" className="cursor-pointer">Is Active (Visible to public)</Label>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter restaurant description"
              rows={4}
            />
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Label>Restaurant Features</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Select all features that apply</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="grid grid-cols-2 gap-2 p-4 border rounded-md bg-muted/10">
              {FEATURE_OPTIONS.map((feature) => (
                <div key={feature} className="flex items-center space-x-2">
                  <Checkbox
                    id={`feature-${feature}`}
                    checked={selectedFeatures.includes(feature)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedFeatures([...selectedFeatures, feature]);
                      } else {
                        setSelectedFeatures(selectedFeatures.filter(f => f !== feature));
                      }
                    }}
                  />
                  <Label 
                    htmlFor={`feature-${feature}`}
                    className="text-sm font-normal cursor-pointer"
                  >
                    {feature}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <Label className="text-base font-semibold">Operating Hours</Label>
            <OperatingHoursEditor 
              value={openingHours} 
              onChange={setOpeningHours} 
            />
          </div>
          
          <div className="space-y-2">
            <Label>Restaurant Image</Label>
            <div className="flex flex-col gap-4">
              {imagePreview && (
                <div className="relative w-full h-48 rounded-lg overflow-hidden border">
                  <OptimizedImage 
                    src={imagePreview} 
                    alt="Restaurant preview" 
                    className="w-full h-full object-cover"
                    aspectRatio="16/9"
                    lazy={false}
                  />
                </div>
              )}
              
              <div className="flex items-center gap-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  className="flex gap-2" 
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  {imagePreview ? 'Change Image' : 'Upload Image'}
                </Button>
                <Input 
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                />
                
                {imagePreview && (
                  <Button 
                    type="button" 
                    variant="ghost" 
                    className="text-destructive hover:text-destructive" 
                    onClick={() => {
                      setImagePreview(null);
                      setImageFile(null);
                      setImageUrl("");
                      if (fileInputRef.current) {
                        fileInputRef.current.value = '';
                      }
                    }}
                  >
                    Remove Image
                  </Button>
                )}
              </div>
              
              <p className="text-xs text-muted-foreground">
                Or you can provide an image URL:
              </p>
              <Input
                id="imageUrl"
                value={imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  if (e.target.value && !imageFile) {
                    setImagePreview(e.target.value);
                  }
                }}
                placeholder="Enter image URL (optional if uploading)"
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : restaurant ? "Update Restaurant" : "Create Restaurant"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
