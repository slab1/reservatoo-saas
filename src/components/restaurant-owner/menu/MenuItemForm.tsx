import { useState, useEffect, useRef } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { menuItemApi } from '@/api/menuItem';
import { MenuCategory, MenuItem } from '@/api/types';
import { toast } from 'sonner';
import { ImageUpload } from '@/components/ui/image-upload';
import { FileUpload } from '@/components/ui/file-upload';
import { supabase } from '@/integrations/supabase/client';
import { ImageIcon, X, Image, Upload } from 'lucide-react';
import { OptimizedImage } from '@/components/ui/optimized-image';

import { inventoryApi, InventoryItem } from '@/api/inventory';
import { Plus, Trash2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface MenuItemIngredient {
  ingredient_id: string;
  quantity_required: number;
  unit: string;
  ingredient?: InventoryItem;
}

interface MenuItemFormProps {
  open: boolean;
  onClose: () => void;
  menuItem: MenuItem | null;
  restaurantId: string;
  categories: MenuCategory[];
  onSave: () => void;
}

export function MenuItemForm({ 
  open, 
  onClose, 
  menuItem, 
  restaurantId, 
  categories,
  onSave 
}: MenuItemFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [preparationTime, setPreparationTime] = useState<string>('');
  const [dietaryTags, setDietaryTags] = useState<string>('');
  const [allergens, setAllergens] = useState<string>('');
  const [sortOrder, setSortOrder] = useState('0');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [localImageUrl, setLocalImageUrl] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [availableIngredients, setAvailableIngredients] = useState<InventoryItem[]>([]);
  const [selectedIngredients, setSelectedIngredients] = useState<MenuItemIngredient[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch available ingredients
  useEffect(() => {
    const fetchIngredients = async () => {
      if (restaurantId && open) {
        const ingredients = await inventoryApi.getAll(restaurantId);
        setAvailableIngredients(ingredients);
      }
    };
    fetchIngredients();
  }, [restaurantId, open]);

  // Reset form when menu item changes
  useEffect(() => {
    if (menuItem) {
      setName(menuItem.name || '');
      setDescription(menuItem.description || '');
      setPrice(menuItem.price?.toString() || '');
      setCategoryId(menuItem.category_id || '');
      setIsAvailable(menuItem.is_available ?? true);
      setPreparationTime(menuItem.preparation_time?.toString() || '');
      setDietaryTags(menuItem.dietary_tags?.join(', ') || '');
      setAllergens(menuItem.allergens?.join(', ') || '');
      setSortOrder(menuItem.sort_order?.toString() || '0');
      setImageUrl(menuItem.image_url || '');
      setLocalImageUrl(menuItem.image_url || null);

      // Fetch menu item ingredients
      const fetchMenuItemIngredients = async () => {
        const ingredients = await menuItemApi.getIngredients(menuItem.id);
        setSelectedIngredients(ingredients.map((ing: any) => ({
          ingredient_id: ing.ingredient_id,
          quantity_required: ing.quantity_required,
          unit: ing.unit,
          ingredient: ing.ingredient
        })));
      };
      fetchMenuItemIngredients();
    } else {
      resetForm();
    }
  }, [menuItem, open]);

  const resetForm = () => {
    setName('');
    setDescription('');
    setPrice('');
    setCategoryId('');
    setIsAvailable(true);
    setPreparationTime('');
    setDietaryTags('');
    setAllergens('');
    setSortOrder('0');
    setImageUrl('');
    setLocalImageUrl(null);
    setFile(null);
    setSelectedIngredients([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAddIngredient = () => {
    setSelectedIngredients([...selectedIngredients, { ingredient_id: '', quantity_required: 0, unit: '' }]);
  };

  const handleRemoveIngredient = (index: number) => {
    const newIngredients = [...selectedIngredients];
    newIngredients.splice(index, 1);
    setSelectedIngredients(newIngredients);
  };

  const handleIngredientChange = (index: number, field: keyof MenuItemIngredient, value: any) => {
    const newIngredients = [...selectedIngredients];
    
    if (field === 'ingredient_id') {
      const ingredient = availableIngredients.find(i => i.id === value);
      newIngredients[index] = { 
        ...newIngredients[index], 
        [field]: value,
        unit: ingredient?.unit || '' 
      };
    } else {
      newIngredients[index] = { ...newIngredients[index], [field]: value };
    }
    
    setSelectedIngredients(newIngredients);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      
      // Preview the image
      const objectUrl = URL.createObjectURL(selectedFile);
      setLocalImageUrl(objectUrl);
    }
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!file) return imageUrl;
    
    try {
      setIsUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${menuItem?.id || Date.now()}.${fileExt}`;
      const filePath = `menu-items/${fileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from('restaurant-images')
        .upload(filePath, file, { upsert: true });
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage
        .from('restaurant-images')
        .getPublicUrl(filePath);
      
      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error('Failed to upload image');
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (!name || !price || !restaurantId) {
        toast.error('Please fill in all required fields');
        return;
      }
      
      setIsSubmitting(true);
      
      // Upload image if a file is selected
      let finalImageUrl = imageUrl;
      if (file) {
        finalImageUrl = await uploadImage() || imageUrl;
      }

      const menuItemData = {
        name,
        description,
        price: parseFloat(price),
        category_id: categoryId || undefined,
        is_available: isAvailable,
        preparation_time: preparationTime ? parseInt(preparationTime) : undefined,
        dietary_tags: dietaryTags ? dietaryTags.split(',').map(t => t.trim()) : undefined,
        allergens: allergens ? allergens.split(',').map(t => t.trim()) : undefined,
        sort_order: parseInt(sortOrder) || 0,
        image_url: finalImageUrl || undefined,
        restaurant_id: restaurantId
      };

      let savedMenuItem: MenuItem | null = null;
      if (menuItem) {
        // Update existing menu item
        savedMenuItem = await menuItemApi.update(menuItem.id, menuItemData);
        toast.success('Menu item updated successfully');
      } else {
        // Create new menu item
        savedMenuItem = await menuItemApi.create(menuItemData);
        toast.success('Menu item added successfully');
      }
      
      // Update ingredients if menu item was saved successfully
      if (savedMenuItem) {
        await menuItemApi.updateIngredients(
          savedMenuItem.id, 
          selectedIngredients
            .filter(ing => ing.ingredient_id && ing.quantity_required > 0)
            .map(ing => ({
              ingredient_id: ing.ingredient_id,
              quantity_required: ing.quantity_required,
              unit: ing.unit
            }))
        );
      }
      
      onSave();
    } catch (error) {
      console.error('Error saving menu item:', error);
      toast.error('Failed to save menu item');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveImage = () => {
    setLocalImageUrl(null);
    setImageUrl('');
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{menuItem ? 'Edit' : 'Add'} Menu Item</DialogTitle>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Item name"
              required
            />
          </div>
          
          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Item description"
              rows={3}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="price">Price *</Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5">$</span>
                <Input
                  id="price"
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="pl-6"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="preparation_time">Prep Time (min)</Label>
              <Input
                id="preparation_time"
                type="number"
                value={preparationTime}
                onChange={(e) => setPreparationTime(e.target.value)}
                placeholder="15"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="category">Category</Label>
              <Select value={categoryId || '_uncategorized_'} onValueChange={(value) => setCategoryId(value === '_uncategorized_' ? '' : value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_uncategorized_">Uncategorized</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sort_order">Sort Order</Label>
              <Input
                id="sort_order"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="dietary_tags">Dietary Tags (comma separated)</Label>
            <Input
              id="dietary_tags"
              value={dietaryTags}
              onChange={(e) => setDietaryTags(e.target.value)}
              placeholder="Vegan, Gluten-free, Spicy"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="allergens">Allergens (comma separated)</Label>
            <Input
              id="allergens"
              value={allergens}
              onChange={(e) => setAllergens(e.target.value)}
              placeholder="Nuts, Dairy, Shellfish"
            />
          </div>

          <Separator className="my-2" />
          
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Ingredients & Recipe</Label>
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                onClick={handleAddIngredient}
                className="h-8"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Ingredient
              </Button>
            </div>
            
            <div className="space-y-3">
              {selectedIngredients.map((item, index) => (
                <div key={index} className="flex gap-2 items-end">
                  <div className="flex-1 grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">Ingredient</Label>
                    <Select 
                      value={item.ingredient_id} 
                      onValueChange={(value) => handleIngredientChange(index, 'ingredient_id', value)}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Select ingredient" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableIngredients.map((ing) => {
                          const isLowStock = ing.quantity <= ing.min_stock;
                          return (
                            <SelectItem key={ing.id} value={ing.id}>
                              <div className="flex items-center justify-between w-full gap-4">
                                <span>{ing.name}</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                  isLowStock ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'
                                }`}>
                                  {ing.quantity} {ing.unit}
                                </span>
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="w-24 grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">Qty</Label>
                    <Input
                      type="number"
                      value={item.quantity_required}
                      onChange={(e) => handleIngredientChange(index, 'quantity_required', parseFloat(e.target.value))}
                      placeholder="0.00"
                      className="h-9"
                      min="0"
                      step="0.01"
                    />
                  </div>
                  
                  <div className="w-16 grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">Unit</Label>
                    <Input
                      value={item.unit}
                      readOnly
                      disabled
                      className="h-9 bg-muted"
                    />
                  </div>
                  
                  {item.ingredient_id && (
                    <div className="flex flex-col items-center justify-center h-9 px-2 border rounded-md bg-muted/30">
                      <span className="text-[10px] text-muted-foreground leading-none mb-1">Stock</span>
                      <span className={`text-[10px] font-bold leading-none ${
                        (availableIngredients.find(i => i.id === item.ingredient_id)?.quantity || 0) <= (availableIngredients.find(i => i.id === item.ingredient_id)?.min_stock || 0)
                          ? 'text-amber-600'
                          : 'text-green-600'
                      }`}>
                        {availableIngredients.find(i => i.id === item.ingredient_id)?.quantity || 0}
                      </span>
                    </div>
                  )}
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleRemoveIngredient(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              
              {selectedIngredients.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-2 italic">
                  No ingredients linked. Add ingredients to track stock auto-depletion.
                </p>
              )}
            </div>
          </div>

          <Separator className="my-2" />
          
          <div className="flex items-center gap-2">
            <Switch
              id="available"
              checked={isAvailable}
              onCheckedChange={setIsAvailable}
            />
            <Label htmlFor="available">Available for ordering</Label>
          </div>
          
          <div className="grid gap-2">
            <Label>Item Image</Label>
            {localImageUrl ? (
              <div className="relative rounded-md overflow-hidden aspect-video">
                <OptimizedImage 
                  src={localImageUrl} 
                  alt={name} 
                  className="w-full h-full object-cover" 
                />
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 h-8 w-8 rounded-full"
                  onClick={handleRemoveImage}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="border-2 border-dashed rounded-md p-6 text-center cursor-pointer hover:bg-muted/50 transition-colors"
                   onClick={() => fileInputRef.current?.click()}>
                <Image className="h-8 w-8 mx-auto text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  Click to upload an image
                </p>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            )}
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting || isUploading}>
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={isSubmitting || isUploading || !name || !price}
            isLoading={isSubmitting || isUploading}
          >
            {isSubmitting || isUploading ? 'Saving...' : 'Save Menu Item'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
