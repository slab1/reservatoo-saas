
import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import restaurantApi from "@/api/restaurant";
import { Restaurant } from "@/api/types";
import { Textarea } from "@/components/ui/textarea";
import { RestaurantGallery } from "./RestaurantGallery";
import { Image } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

interface RestaurantFormProps {
  restaurant?: Restaurant | null;
  onClose: () => void;
  onSubmit: () => void;
}

export function RestaurantForm({ restaurant, onClose, onSubmit }: RestaurantFormProps) {
  const [name, setName] = useState(restaurant?.name || "");
  const [description, setDescription] = useState(restaurant?.description || "");
  const [imageUrl, setImageUrl] = useState(restaurant?.image_url || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const { user } = useAuth();

  const canManageGallery = user && (user.role === 'manager' || user.role === 'admin' || user.role === 'superadmin');
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (restaurant) {
        // Update existing restaurant
        await restaurantApi.update(restaurant.id, {
          name,
          description,
          image_url: imageUrl,
          admin_id: restaurant.admin_id, // Only use admin_id from Restaurant type
        });
        toast.success("Restaurant updated successfully");
      } else {
        // Create new restaurant
        await restaurantApi.create({
          name,
          description,
          image_url: imageUrl,
          admin_id: "",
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

  // If showing gallery, render that instead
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
            <Label htmlFor="imageUrl">Image URL</Label>
            <Input
              id="imageUrl"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Enter image URL"
            />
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
