
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import restaurantApi from "@/api/restaurant";
import { Restaurant } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Edit, Trash, Plus, Image } from "lucide-react";
import { RestaurantForm } from "./RestaurantForm";
import { useAuth } from "@/hooks/use-auth";
import { roleApi } from "@/api/role";

export function RestaurantsTable() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [restaurantToDelete, setRestaurantToDelete] = useState<Restaurant | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const { user } = useAuth();

  const { 
    data: restaurants, 
    isLoading, 
    error, 
    refetch 
  } = useQuery({
    queryKey: ["restaurants"],
    queryFn: restaurantApi.getAll
  });

  const canDeleteRestaurant = roleApi.canDeleteRestaurant(user?.role);

  const handleEdit = (restaurant: Restaurant) => {
    setEditingRestaurant(restaurant);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (restaurant: Restaurant) => {
    if (canDeleteRestaurant) {
      setRestaurantToDelete(restaurant);
      setShowDeleteDialog(true);
    } else {
      toast.error("Only superadmins can delete restaurants");
    }
  };

  const handleDelete = async () => {
    if (!restaurantToDelete) return;
    
    try {
      await restaurantApi.delete(restaurantToDelete.id, deleteReason);
      toast.success("Restaurant deleted successfully");
      refetch();
      setShowDeleteDialog(false);
      setRestaurantToDelete(null);
      setDeleteReason("");
    } catch (error) {
      console.error("Error deleting restaurant:", error);
      toast.error("Failed to delete restaurant");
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
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleDeleteClick(restaurant)}
                          disabled={!canDeleteRestaurant}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => handleEdit(restaurant)}
                          title="Manage Gallery"
                        >
                          <Image className="h-4 w-4" />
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

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Restaurant</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{restaurantToDelete?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="delete-reason">Reason for deletion (required)</Label>
              <Textarea
                id="delete-reason"
                placeholder="Please provide a reason for deleting this restaurant"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                rows={4}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowDeleteDialog(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDelete}
              disabled={!deleteReason.trim()}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
