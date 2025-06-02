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
import { Image, Upload } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { ensureStorageBuckets } from "@/integrations/supabase/setupStorage";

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
  const [price, setPrice] = useState(restaurant?.price || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(restaurant?.image_url || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    ensureStorageBuckets();
  }, []);

  const canManageGallery = user && (user.role === 'manager' || user.role === 'admin' || user.role === 'superadmin');
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

      if (restaurant) {
        await restaurantApi.update(restaurant.id, {
          name,
          description,
          image_url: finalImageUrl,
          cuisine,
          price,
          admin_id: adminId,
        });
        toast.success("Restaurant updated successfully");
      } else {
        await restaurantApi.create({
          name,
          description,
          image_url: finalImageUrl,
          cuisine,
          price,
          opening_hours: {},
          admin_id: adminId,
        });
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
            <Label htmlFor="name">Restaurant Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter restaurant name"
              required
            />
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
          <div className="space-y-2">
            <Label htmlFor="cuisine">Cuisine Type</Label>
            <Input
              id="cuisine"
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
              placeholder="e.g., Italian, Asian, Mexican"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="price">Price Range</Label>
            <Input
              id="price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g., $, $$, $$$, $$$$"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Restaurant Image</Label>
            <div className="flex flex-col gap-4">
              {imagePreview && (
                <div className="relative w-full h-48 rounded-lg overflow-hidden border">
                  <img 
                    src={imagePreview} 
                    alt="Restaurant preview" 
                    className="w-full h-full object-cover" 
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
