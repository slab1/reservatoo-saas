
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { PlusCircle, Edit, Trash2, Utensils, Plus, Search } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import restaurantApi from "@/api/restaurant";
import { menuItemApi } from "@/api/menuItem";
import { menuCategoryApi } from "@/api/menuCategory";
import { Input } from "@/components/ui/input";
import { MenuItemForm } from "./menu/MenuItemForm";
import { MenuCategoryForm } from "./menu/MenuCategoryForm";
import { Restaurant, MenuItem, MenuCategory } from "@/api/types";

interface MenuTabProps {
  restaurants: Restaurant[];
}

export function MenuTab({ restaurants }: MenuTabProps) {
  const { user } = useAuth();
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>("");
  const [isMenuItemFormOpen, setIsMenuItemFormOpen] = useState(false);
  const [isCategoryFormOpen, setIsCategoryFormOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Set default restaurant selection
  useEffect(() => {
    if (restaurants.length > 0 && !selectedRestaurantId) {
      setSelectedRestaurantId(restaurants[0].id);
    }
  }, [restaurants, selectedRestaurantId]);

  // Fetch menu items for selected restaurant
  const { 
    data: menuItems = [], 
    isLoading: menuItemsLoading, 
    refetch: refetchMenuItems 
  } = useQuery({
    queryKey: ["menu-items", selectedRestaurantId],
    queryFn: () => selectedRestaurantId ? menuItemApi.getByRestaurantId(selectedRestaurantId) : Promise.resolve([]),
    enabled: !!selectedRestaurantId
  });

  // Fetch menu categories
  const {
    data: categories = [],
    isLoading: categoriesLoading,
    refetch: refetchCategories
  } = useQuery({
    queryKey: ["menu-categories"],
    queryFn: () => menuCategoryApi.getAll(),
  });

  // Filtered menu items based on search and category
  const filteredMenuItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "all" || item.category_id === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Handle adding a new menu item
  const handleAddMenuItem = () => {
    setEditingMenuItem(null);
    setIsMenuItemFormOpen(true);
  };

  // Handle editing a menu item
  const handleEditMenuItem = (menuItem: MenuItem) => {
    setEditingMenuItem(menuItem);
    setIsMenuItemFormOpen(true);
  };

  // Handle deleting a menu item
  const handleDeleteMenuItem = async (menuItemId: string) => {
    if (confirm("Are you sure you want to delete this menu item?")) {
      try {
        await menuItemApi.delete(menuItemId);
        toast.success("Menu item deleted successfully");
        refetchMenuItems();
      } catch (error) {
        toast.error("Error deleting menu item");
        console.error(error);
      }
    }
  };

  // Handle adding a new category
  const handleAddCategory = () => {
    setEditingCategory(null);
    setIsCategoryFormOpen(true);
  };

  // Handle editing a category
  const handleEditCategory = (category: MenuCategory) => {
    setEditingCategory(category);
    setIsCategoryFormOpen(true);
  };

  // Handle toggle menu item availability
  const handleToggleAvailability = async (menuItem: MenuItem) => {
    try {
      await menuItemApi.update(menuItem.id, { is_available: !menuItem.is_available });
      toast.success(`${menuItem.name} ${menuItem.is_available ? 'marked as unavailable' : 'marked as available'}`);
      refetchMenuItems();
    } catch (error) {
      toast.error("Error updating menu item availability");
      console.error(error);
    }
  };

  // Format price for display
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
  };

  // Get category name by ID
  const getCategoryName = (categoryId: string | undefined) => {
    if (!categoryId) return "Uncategorized";
    const category = categories.find(cat => cat.id === categoryId);
    return category ? category.name : "Uncategorized";
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Menu Management</CardTitle>
        <CardDescription>Add, update, and organize your menu items</CardDescription>
      </CardHeader>
      
      <CardContent>
        {restaurants.length === 0 ? (
          <div className="text-center p-6">
            <Utensils className="mx-auto h-12 w-12 text-muted-foreground opacity-50" />
            <p className="mt-2 text-lg font-medium">No restaurants found</p>
            <p className="text-muted-foreground">Please add a restaurant first to manage menus.</p>
          </div>
        ) : (
          <>
            {/* Restaurant selector */}
            <div className="mb-6 flex flex-wrap gap-2">
              {restaurants.map((restaurant) => (
                <Button
                  key={restaurant.id}
                  variant={selectedRestaurantId === restaurant.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedRestaurantId(restaurant.id)}
                >
                  {restaurant.name}
                </Button>
              ))}
            </div>

            {/* Menu management tabs */}
            <Tabs defaultValue="items" className="space-y-4">
              <TabsList>
                <TabsTrigger value="items">Menu Items</TabsTrigger>
                <TabsTrigger value="categories">Categories</TabsTrigger>
              </TabsList>

              {/* Menu Items Tab */}
              <TabsContent value="items" className="space-y-4">
                <div className="flex justify-between items-center flex-wrap gap-2">
                  <div className="flex gap-2 flex-1">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search menu items..."
                        className="pl-8"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    
                    <select 
                      className="border rounded-md px-3 py-2"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                      <option value="all">All Categories</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <Button onClick={handleAddMenuItem}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Menu Item
                  </Button>
                </div>

                {menuItemsLoading ? (
                  <div className="py-4 text-center">Loading menu items...</div>
                ) : filteredMenuItems && filteredMenuItems.length > 0 ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredMenuItems.map((menuItem) => (
                      <Card key={menuItem.id} className={menuItem.is_available ? "" : "opacity-70"}>
                        <div className="aspect-video relative overflow-hidden rounded-t-lg">
                          {menuItem.image_url ? (
                            <img 
                              src={menuItem.image_url} 
                              alt={menuItem.name} 
                              className="object-cover w-full h-full" 
                            />
                          ) : (
                            <div className="bg-muted w-full h-full flex items-center justify-center">
                              <Utensils className="h-12 w-12 text-muted-foreground" />
                            </div>
                          )}
                          {!menuItem.is_available && (
                            <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                              <p className="text-muted-foreground font-medium">Currently Unavailable</p>
                            </div>
                          )}
                        </div>
                        
                        <CardContent className="pt-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-semibold">{menuItem.name}</h3>
                              <p className="text-sm text-muted-foreground">{getCategoryName(menuItem.category_id)}</p>
                            </div>
                            <p className="font-medium">{formatPrice(menuItem.price)}</p>
                          </div>
                          
                          {menuItem.description && (
                            <p className="mt-2 text-sm line-clamp-3">{menuItem.description}</p>
                          )}
                        </CardContent>
                        
                        <CardFooter className="flex justify-between pt-0">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => handleToggleAvailability(menuItem)}
                          >
                            {menuItem.is_available ? 'Mark Unavailable' : 'Mark Available'}
                          </Button>
                          
                          <div className="flex gap-1">
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => handleEditMenuItem(menuItem)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => handleDeleteMenuItem(menuItem.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-8 border rounded-lg bg-muted/30">
                    <Utensils className="mx-auto h-10 w-10 text-muted-foreground" />
                    <p className="mt-2">No menu items found</p>
                    <p className="text-sm text-muted-foreground mb-4">
                      {searchTerm || categoryFilter !== "all" ? "Try adjusting your search or filter" : "Add your first menu item to get started"}
                    </p>
                    {!searchTerm && categoryFilter === "all" && (
                      <Button onClick={handleAddMenuItem} variant="outline">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Your First Item
                      </Button>
                    )}
                  </div>
                )}
              </TabsContent>

              {/* Categories Tab */}
              <TabsContent value="categories" className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Menu Categories</h3>
                  <Button onClick={handleAddCategory}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Category
                  </Button>
                </div>

                {categoriesLoading ? (
                  <div className="py-4 text-center">Loading categories...</div>
                ) : categories && categories.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((category) => (
                      <Card key={category.id}>
                        <CardHeader>
                          <CardTitle>{category.name}</CardTitle>
                          {category.description && (
                            <CardDescription>{category.description}</CardDescription>
                          )}
                        </CardHeader>
                        <CardFooter className="flex justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEditCategory(category)}
                          >
                            <Edit className="h-4 w-4 mr-1" /> Edit
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-8 border rounded-lg bg-muted/30">
                    <p className="mb-4">No categories found</p>
                    <Button onClick={handleAddCategory} variant="outline">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Your First Category
                    </Button>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </CardContent>

      {/* Menu Item Form Dialog */}
      <MenuItemForm
        open={isMenuItemFormOpen}
        onClose={() => setIsMenuItemFormOpen(false)}
        menuItem={editingMenuItem}
        restaurantId={selectedRestaurantId}
        categories={categories}
        onSave={() => {
          setIsMenuItemFormOpen(false);
          refetchMenuItems();
        }}
      />

      {/* Category Form Dialog */}
      <MenuCategoryForm
        open={isCategoryFormOpen}
        onClose={() => setIsCategoryFormOpen(false)}
        category={editingCategory}
        onSave={() => {
          setIsCategoryFormOpen(false);
          refetchCategories();
        }}
      />
    </Card>
  );
}
