
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import restaurantApi from "@/api/restaurant";
import { Restaurant } from "@/api/types";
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
import { Edit, Trash, Plus } from "lucide-react";
import { RestaurantForm } from "./RestaurantForm";

export function RestaurantsTable() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const { 
    data: restaurants, 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["restaurants"],
    queryFn: restaurantApi.getAll
  });

  const handleEdit = (restaurant: Restaurant) => {
    setEditingRestaurant(restaurant);
    setIsFormOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this restaurant?")) {
      try {
        await restaurantApi.delete(id);
        toast.success("Restaurant deleted successfully");
        refetch();
      } catch (error) {
        console.error("Error deleting restaurant:", error);
        toast.error("Failed to delete restaurant");
      }
    }
  };

  const handleFormClose = () => {
    setIsFormOpen(false);
    setEditingRestaurant(null);
  };

  const handleFormSubmit = async () => {
    await refetch();
    handleFormClose();
  };

  const filteredRestaurants = (restaurants as Restaurant[] || [])?.filter(restaurant => 
    restaurant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (restaurant.description && restaurant.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (error) {
    return <div>Error loading restaurants: {(error as Error).message}</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Restaurants</h2>
        <Button onClick={() => setIsFormOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Restaurant
        </Button>
      </div>

      {isFormOpen && (
        <RestaurantForm 
          restaurant={editingRestaurant} 
          onClose={handleFormClose} 
          onSubmit={handleFormSubmit} 
        />
      )}

      <div>
        <Input
          placeholder="Search restaurants..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm mb-4"
        />
      </div>

      {isLoading ? (
        <div>Loading restaurants...</div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Locations</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRestaurants.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center">
                    No restaurants found
                  </TableCell>
                </TableRow>
              ) : (
                filteredRestaurants.map((restaurant) => (
                  <TableRow key={restaurant.id}>
                    <TableCell className="font-medium">{restaurant.name}</TableCell>
                    <TableCell>{restaurant.description || "No description"}</TableCell>
                    <TableCell>{restaurant.locations?.length || 0} locations</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(restaurant)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(restaurant.id)}>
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
