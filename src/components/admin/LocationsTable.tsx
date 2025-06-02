
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { locationApi } from "@/api/location";
import restaurantApi from "@/api/restaurant";
import { Restaurant, RestaurantLocation } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Edit, Trash, Plus, MapPin } from "lucide-react";
import { LocationForm } from "./LocationForm";

export function LocationsTable() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<RestaurantLocation | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const { 
    data: restaurants = [], 
    isLoading: isLoadingRestaurants 
  } = useQuery({
    queryKey: ["restaurants"],
    queryFn: restaurantApi.getAll
  });

  const { 
    data: locations, 
    isLoading: isLoadingLocations, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["locations"],
    queryFn: async () => {
      // Get all restaurants
      const allRestaurants = await restaurantApi.getAll();
      
      // Get all locations from each restaurant
      const allLocations: RestaurantLocation[] = [];
      for (const restaurant of allRestaurants) {
        if (restaurant.locations) {
          for (const location of restaurant.locations) {
            // Add restaurant info to each location
            allLocations.push({
              ...location,
              restaurant
            });
          }
        }
      }
      
      return allLocations;
    }
  });

  const handleEdit = (location: RestaurantLocation) => {
    setEditingLocation(location);
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this location?")) {
      try {
        await locationApi.delete(id);
        toast.success("Location deleted successfully");
        refetch();
      } catch (error) {
        console.error("Error deleting location:", error);
        toast.error("Failed to delete location");
      }
    }
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingLocation(null);
  };

  const handleFormSubmit = async () => {
    await refetch();
    handleFormClose();
  };

  const filteredLocations = locations?.filter(location => 
    location.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
    location.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
    location.state.toLowerCase().includes(searchTerm.toLowerCase()) ||
    location.restaurant?.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const isLoading = isLoadingRestaurants || isLoadingLocations;

  if (error) {
    return <div>Error loading locations: {(error as Error).message}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Restaurant Locations</h2>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Location
        </Button>
      </div>

      {isFormOpen && (
        <LocationForm 
          location={editingLocation} 
          restaurants={restaurants as Restaurant[]}
          onClose={handleFormClose} 
          onSubmit={handleFormSubmit} 
        />
      )}

      <div>
        <Input
          placeholder="Search locations..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm mb-4"
        />
      </div>

      {isLoading ? (
        <div>Loading locations...</div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Restaurant</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>City</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLocations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center">
                    No locations found
                  </TableCell>
                </TableRow>
              ) : (
                filteredLocations.map((location) => (
                  <TableRow key={location.id}>
                    <TableCell className="font-medium">{location.restaurant?.name || "Restaurant"}</TableCell>
                    <TableCell>{location.address}</TableCell>
                    <TableCell>{location.city}</TableCell>
                    <TableCell>{location.state}</TableCell>
                    <TableCell>{location.phone}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(location)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(location.id)}>
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
