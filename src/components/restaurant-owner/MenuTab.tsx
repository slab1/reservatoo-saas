
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, DollarSign, ImageIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Restaurant } from '@/api/types';
import { OptimizedImage } from '@/components/ui/optimized-image';

interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  category_id?: string;
  restaurant_id?: string;
  image_url?: string;
  is_available: boolean;
  created_at: string;
}

interface MenuCategory {
  id: string;
  name: string;
  description?: string;
}

interface MenuTabProps {
  restaurantId?: string;
}

export function MenuTab({ restaurantId }: MenuTabProps) {
  const [selectedRestaurant, setSelectedRestaurant] = useState<string>(
    restaurantId || ''
  );

  useEffect(() => {
    if (restaurantId) {
      setSelectedRestaurant(restaurantId);
    }
  }, [restaurantId]);
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = useState(false);
  const [isAddCategoryDialogOpen, setIsAddCategoryDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  
  const [newItem, setNewItem] = useState({
    name: '',
    description: '',
    price: 0,
    category_id: '',
    image_url: '',
    is_available: true
  });

  const [newCategory, setNewCategory] = useState({
    name: '',
    description: ''
  });

  const queryClient = useQueryClient();

  // Fetch menu categories for selected restaurant
  const { data: categories = [] } = useQuery({
    queryKey: ['menu-categories', selectedRestaurant],
    queryFn: async () => {
      if (!selectedRestaurant) return [];
      const { data, error } = await supabase
        .from('menu_categories')
        .select('*')
        .eq('restaurant_id', selectedRestaurant)
        .order('name');
      
      if (error) throw error;
      return data as MenuCategory[];
    },
    enabled: !!selectedRestaurant
  });

  // Fetch menu items for selected restaurant
  const { data: menuItems = [], isLoading } = useQuery({
    queryKey: ['menu-items', selectedRestaurant],
    queryFn: async () => {
      if (!selectedRestaurant) return [];
      
      const { data, error } = await supabase
        .from('menu_items')
        .select(`
          *,
          menu_categories(name)
        `)
        .eq('restaurant_id', selectedRestaurant)
        .order('category_id', { ascending: true });
      
      if (error) throw error;
      return data as unknown as (MenuItem & { menu_categories?: { name: string } })[];
    },
    enabled: !!selectedRestaurant
  });

  // Create category mutation
  const createCategoryMutation = useMutation({
    mutationFn: async (category: typeof newCategory) => {
      if (!selectedRestaurant) throw new Error("No restaurant selected");
      const { data, error } = await supabase
        .from('menu_categories')
        .insert({
          ...category,
          restaurant_id: selectedRestaurant
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-categories', selectedRestaurant] });
      setIsAddCategoryDialogOpen(false);
      setNewCategory({ name: '', description: '' });
      toast.success('Category created successfully');
    },
    onError: (error: any) => {
      toast.error('Failed to create category: ' + error.message);
    }
  });

  // Create/update item mutation
  const saveItemMutation = useMutation({
    mutationFn: async (item: typeof newItem & { id?: string }) => {
      if (!selectedRestaurant) throw new Error("No restaurant selected");
      const itemData = {
        ...item,
        restaurant_id: selectedRestaurant,
        category_id: item.category_id || null
      };

      if (item.id) {
        // Update existing item
        const { data, error } = await supabase
          .from('menu_items')
          .update(itemData)
          .eq('id', item.id)
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } else {
        // Create new item
        const { data, error } = await supabase
          .from('menu_items')
          .insert(itemData)
          .select()
          .single();
        
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items', selectedRestaurant] });
      setIsAddItemDialogOpen(false);
      setEditingItem(null);
      setNewItem({
        name: '',
        description: '',
        price: 0,
        category_id: '',
        image_url: '',
        is_available: true
      });
      toast.success(editingItem ? 'Item updated successfully' : 'Item created successfully');
    },
    onError: (error: any) => {
      toast.error('Failed to save item: ' + error.message);
    }
  });

  // Delete item mutation
  const deleteItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const { error } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', itemId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-items', selectedRestaurant] });
      toast.success('Item deleted successfully');
    },
    onError: (error) => {
      toast.error('Failed to delete item: ' + error.message);
    }
  });

  const handleEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setNewItem({
      name: item.name,
      description: item.description || '',
      price: item.price,
      category_id: item.category_id || '',
      image_url: item.image_url || '',
      is_available: item.is_available
    });
    setIsAddItemDialogOpen(true);
  };

  const handleSubmitItem = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedRestaurant) {
      toast.error('Please select a restaurant');
      return;
    }

    const itemToSave = editingItem 
      ? { ...newItem, id: editingItem.id }
      : newItem;

    saveItemMutation.mutate(itemToSave);
  };

  const handleSubmitCategory = (e: React.FormEvent) => {
    e.preventDefault();
    createCategoryMutation.mutate(newCategory);
  };

  const handleDeleteItem = (itemId: string) => {
    if (window.confirm('Are you sure you want to delete this menu item?')) {
      deleteItemMutation.mutate(itemId);
    }
  };

  // Group items by category
  const groupedItems = menuItems.reduce((acc, item) => {
    const categoryName = item.menu_categories?.name || 'Uncategorized';
    if (!acc[categoryName]) {
      acc[categoryName] = [];
    }
    acc[categoryName].push(item);
    return acc;
  }, {} as Record<string, typeof menuItems>);

  if (restaurants.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Menu Management</CardTitle>
          <CardDescription>No restaurants available</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Please create a restaurant first to manage menu items.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Restaurant Selection */}
      {restaurants.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Select Restaurant</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedRestaurant} onValueChange={setSelectedRestaurant}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a restaurant" />
              </SelectTrigger>
              <SelectContent>
                {restaurants.map((restaurant) => (
                  <SelectItem key={restaurant.id} value={restaurant.id}>
                    {restaurant.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex gap-4">
        <Dialog open={isAddCategoryDialogOpen} onOpenChange={setIsAddCategoryDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Menu Category</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmitCategory} className="space-y-4">
              <div>
                <Label htmlFor="category_name">Category Name</Label>
                <Input
                  id="category_name"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="category_description">Description</Label>
                <Textarea
                  id="category_description"
                  value={newCategory.description}
                  onChange={(e) => setNewCategory(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" disabled={createCategoryMutation.isPending}>
                  {createCategoryMutation.isPending ? 'Creating...' : 'Create Category'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setIsAddCategoryDialogOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isAddItemDialogOpen} onOpenChange={(open) => {
          setIsAddItemDialogOpen(open);
          if (!open) {
            setEditingItem(null);
            setNewItem({
              name: '',
              description: '',
              price: 0,
              category_id: '',
              image_url: '',
              is_available: true
            });
          }
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Menu Item
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingItem ? 'Edit Menu Item' : 'Add Menu Item'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmitItem} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="item_name">Item Name</Label>
                  <Input
                    id="item_name"
                    value={newItem.name}
                    onChange={(e) => setNewItem(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="item_price">Price</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="item_price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={newItem.price}
                      onChange={(e) => setNewItem(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
              </div>
              
              <div>
                <Label htmlFor="item_category">Category</Label>
                <Select value={newItem.category_id} onValueChange={(value) => setNewItem(prev => ({ ...prev, category_id: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="item_description">Description</Label>
                <Textarea
                  id="item_description"
                  value={newItem.description}
                  onChange={(e) => setNewItem(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="item_image">Image URL</Label>
                <div className="relative">
                  <ImageIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="item_image"
                    type="url"
                    value={newItem.image_url}
                    onChange={(e) => setNewItem(prev => ({ ...prev, image_url: e.target.value }))}
                    className="pl-9"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="item_available"
                  checked={newItem.is_available}
                  onCheckedChange={(checked) => setNewItem(prev => ({ ...prev, is_available: checked }))}
                />
                <Label htmlFor="item_available">Available for ordering</Label>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={saveItemMutation.isPending}>
                  {saveItemMutation.isPending ? 'Saving...' : (editingItem ? 'Update Item' : 'Add Item')}
                </Button>
                <Button type="button" variant="outline" onClick={() => setIsAddItemDialogOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Menu Items */}
      {isLoading ? (
        <Card>
          <CardContent className="py-8">
            <div className="text-center">Loading menu items...</div>
          </CardContent>
        </Card>
      ) : Object.keys(groupedItems).length === 0 ? (
        <Card>
          <CardContent className="py-8">
            <div className="text-center text-muted-foreground">
              <p>No menu items found</p>
              <p className="text-sm mt-1">Start by adding your first menu item</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedItems).map(([categoryName, items]) => (
            <Card key={categoryName}>
              <CardHeader>
                <CardTitle>{categoryName}</CardTitle>
                <CardDescription>{items.length} item{items.length !== 1 ? 's' : ''}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-medium">{item.name}</h4>
                          <Badge variant={item.is_available ? "secondary" : "outline"}>
                            {item.is_available ? 'Available' : 'Unavailable'}
                          </Badge>
                          <span className="font-semibold text-primary">${item.price.toFixed(2)}</span>
                        </div>
                        {item.description && (
                          <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                        )}
                        {item.image_url && (
                          <OptimizedImage 
                            src={item.image_url} 
                            alt={item.name}
                            className="w-16 h-16 object-cover rounded mt-2"
                          />
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditItem(item)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
