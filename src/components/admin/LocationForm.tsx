
import { useState } from "react";
import { toast } from "sonner";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { locationApi } from "@/api/location";
import { Restaurant, RestaurantLocation } from "@/api/types";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";

interface LocationFormProps {
  location?: RestaurantLocation | null;
  restaurants: Restaurant[];
  onClose: () => void;
  onSubmit: () => void;
}

export function LocationForm({ location, restaurants, onClose, onSubmit }: LocationFormProps) {
  const [restaurantId, setRestaurantId] = useState(location?.restaurant_id || "");
  const [address, setAddress] = useState(location?.address || "");
  const [city, setCity] = useState(location?.city || "");
  const [state, setState] = useState(location?.state || "");
  const [zip, setZip] = useState(location?.zip || "");
  const [phone, setPhone] = useState(location?.phone || "");
  const [email, setEmail] = useState(location?.email || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!restaurantId) {
      toast.error("Please select a restaurant");
      return;
    }
    
    setIsSubmitting(true);

    try {
      const locationData = {
        restaurant_id: restaurantId,
        address,
        city,
        state,
        zip,
        phone,
        email
      };

      if (location) {
        // Update existing location using softDelete and create to simulate update
        await locationApi.softDelete(location.id);
        await locationApi.create({
          ...locationData,
          id: location.id
        });
        toast.success("Location updated successfully");
      } else {
        // Create new location
        await locationApi.create(locationData);
        toast.success("Location created successfully");
      }
      onSubmit();
    } catch (error) {
      console.error("Error saving location:", error);
      toast.error("Failed to save location");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto my-4">
      <CardHeader>
        <CardTitle>{location ? "Edit Location" : "Add New Location"}</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="restaurant">Restaurant</Label>
            <Select 
              value={restaurantId} 
              onValueChange={setRestaurantId}
              disabled={!!location} // Disable changing restaurant if editing existing location
            >
              <SelectTrigger id="restaurant">
                <SelectValue placeholder="Select a restaurant" />
              </SelectTrigger>
              <SelectContent>
                {restaurants.map((restaurant) => (
                  <SelectItem key={restaurant.id} value={restaurant.id}>
                    {restaurant.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter street address"
              required
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Enter city"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Enter state"
                required
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="zip">ZIP Code</Label>
              <Input
                id="zip"
                value={zip}
                onChange={(e) => setZip(e.target.value)}
                placeholder="Enter ZIP code"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
                required
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="email">Email (Optional)</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
            />
          </div>
        </CardContent>
        <CardFooter className="flex justify-between">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : location ? "Update Location" : "Create Location"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
