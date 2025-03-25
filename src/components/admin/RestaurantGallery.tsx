
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Trash, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { roleApi } from "@/api/role";

interface GalleryImage {
  id: string;
  url: string;
  caption?: string;
  restaurant_id: string;
  created_at: string;
}

interface RestaurantGalleryProps {
  restaurantId: string;
  onClose: () => void;
}

export function RestaurantGallery({ restaurantId, onClose }: RestaurantGalleryProps) {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newImageCaption, setNewImageCaption] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuth();

  const canManageGallery = user && (user.role === 'manager' || user.role === 'admin' || user.role === 'superadmin');

  useEffect(() => {
    fetchGalleryImages();
  }, [restaurantId]);

  const fetchGalleryImages = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("restaurant_gallery")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setImages(data || []);
    } catch (error) {
      console.error("Error fetching gallery images:", error);
      toast.error("Failed to load gallery images");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newImageUrl.trim()) return;
    
    setIsSubmitting(true);
    try {
      const { data, error } = await supabase
        .from("restaurant_gallery")
        .insert({
          restaurant_id: restaurantId,
          url: newImageUrl,
          caption: newImageCaption || null,
        })
        .select()
        .single();

      if (error) throw error;
      
      setImages([data as GalleryImage, ...images]);
      setNewImageUrl("");
      setNewImageCaption("");
      toast.success("Image added to gallery");
    } catch (error) {
      console.error("Error adding gallery image:", error);
      toast.error("Failed to add gallery image");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!confirm("Are you sure you want to delete this image?")) return;
    
    try {
      const { error } = await supabase
        .from("restaurant_gallery")
        .delete()
        .eq("id", imageId);

      if (error) throw error;
      
      setImages(images.filter(img => img.id !== imageId));
      toast.success("Image deleted from gallery");
    } catch (error) {
      console.error("Error deleting gallery image:", error);
      toast.error("Failed to delete gallery image");
    }
  };

  if (!canManageGallery) {
    return (
      <Card className="w-full max-w-2xl mx-auto my-4">
        <CardHeader>
          <CardTitle>Restaurant Gallery</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center py-4">You do not have permission to manage the gallery.</p>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={onClose}>Close</Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-4xl mx-auto my-4">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Manage Restaurant Gallery</CardTitle>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      
      <CardContent className="space-y-6">
        <form onSubmit={handleAddImage} className="space-y-4 border-b pb-6">
          <h3 className="text-lg font-medium">Add New Image</h3>
          <div className="space-y-2">
            <Label htmlFor="imageUrl">Image URL</Label>
            <Input
              id="imageUrl"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              placeholder="https://example.com/image.jpg"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="imageCaption">Caption (optional)</Label>
            <Textarea
              id="imageCaption"
              value={newImageCaption}
              onChange={(e) => setNewImageCaption(e.target.value)}
              placeholder="Enter image caption"
            />
          </div>
          <Button type="submit" disabled={isSubmitting || !newImageUrl.trim()}>
            <Plus className="mr-2 h-4 w-4" />
            {isSubmitting ? "Adding..." : "Add Image"}
          </Button>
        </form>

        <div className="space-y-4">
          <h3 className="text-lg font-medium">Gallery Images</h3>
          
          {isLoading ? (
            <p className="text-center py-4">Loading gallery images...</p>
          ) : images.length === 0 ? (
            <p className="text-center py-4">No images in gallery yet</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {images.map((image) => (
                <div key={image.id} className="relative group">
                  <div className="aspect-square rounded-md overflow-hidden border">
                    <img 
                      src={image.url} 
                      alt={image.caption || "Gallery image"} 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-black/70 text-white p-2 text-sm">
                    {image.caption || "No caption"}
                  </div>
                  <Button 
                    variant="destructive" 
                    size="icon"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleDeleteImage(image.id)}
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
      
      <CardFooter className="flex justify-end">
        <Button onClick={onClose}>Close</Button>
      </CardFooter>
    </Card>
  );
}
