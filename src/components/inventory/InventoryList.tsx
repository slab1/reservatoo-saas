
import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { AlertTriangle, Edit, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface InventoryListProps {
  searchTerm?: string;
  showLowStockOnly?: boolean;
}

interface InventoryItem {
  id: string;
  current_quantity: number;
  ingredient_id: string;
  last_updated?: string;
  restaurant_location_id?: string;
  ingredients?: {
    id?: string;
    name?: string;
    category?: string;
    unit_of_measure?: string;
    description?: string;
    minimum_stock_level?: number;
    cost_per_unit?: number;
  };
}

export function InventoryList({ searchTerm = '', showLowStockOnly = false }: InventoryListProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: inventoryItems, isLoading } = useQuery({
    queryKey: ['inventory-list', searchTerm, showLowStockOnly],
    queryFn: async () => {
      let query = (supabase as any)
        .from('stock_levels')
        .select(`
          *,
          ingredients:ingredient_id (
            id,
            name,
            category,
            unit_of_measure,
            description,
            minimum_stock_level,
            cost_per_unit
          )
        `);

      if (showLowStockOnly) {
        query = query.lte('current_quantity', 10);
      }

      const { data, error } = await query.order('current_quantity', { ascending: true });

      if (error) throw error;

      let filteredData = (data || []) as InventoryItem[];
      if (searchTerm) {
        filteredData = filteredData.filter((item) =>
          item.ingredients?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.ingredients?.category?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }

      return filteredData;
    },
  });

  const deleteIngredientMutation = useMutation({
    mutationFn: async (ingredientId: string) => {
      const { error } = await (supabase as any)
        .from('ingredients')
        .delete()
        .eq('id', ingredientId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-list'] });
      toast({ title: 'Ingredient deleted successfully' });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error deleting ingredient',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center h-32">Loading inventory...</div>;
  }

  if (!inventoryItems || inventoryItems.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            {showLowStockOnly ? 'No low stock items found' : 'No inventory items found'}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {inventoryItems.map((item) => {
        const minimumLevel = item.ingredients?.minimum_stock_level || 10;
        const stockPercentage = minimumLevel > 0 
          ? Math.min((item.current_quantity / minimumLevel) * 100, 100)
          : 100;
        
        const isLowStock = item.current_quantity <= minimumLevel;
        const isCritical = item.current_quantity <= minimumLevel * 0.5;

        return (
          <Card key={item.id} className={isCritical ? 'border-destructive' : ''}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div>
                    <CardTitle className="text-lg">{item.ingredients?.name || 'Unknown Ingredient'}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {item.ingredients?.category || 'No Category'} • {item.ingredients?.unit_of_measure || 'units'}
                    </p>
                  </div>
                  {isLowStock && (
                    <Badge variant={isCritical ? 'destructive' : 'secondary'}>
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      {isCritical ? 'Critical' : 'Low Stock'}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm">
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => item.ingredient_id && deleteIngredientMutation.mutate(item.ingredient_id)}
                    disabled={deleteIngredientMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <p className="text-sm font-medium">Current Stock</p>
                  <p className="text-2xl font-bold">{item.current_quantity || 0}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Minimum Level</p>
                  <p className="text-lg">{minimumLevel}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Unit Cost</p>
                  <p className="text-lg">${(item.ingredients?.cost_per_unit || 0).toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm font-medium">Total Value</p>
                  <p className="text-lg font-semibold">
                    ${((item.current_quantity || 0) * (item.ingredients?.cost_per_unit || 0)).toFixed(2)}
                  </p>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Stock Level</span>
                  <span>{stockPercentage.toFixed(0)}%</span>
                </div>
                <Progress 
                  value={stockPercentage} 
                  className={`h-2 ${isCritical ? 'bg-destructive/20' : ''}`}
                />
              </div>

              {item.ingredients?.description && (
                <p className="text-sm text-muted-foreground mt-3">
                  {item.ingredients.description}
                </p>
              )}

              <div className="flex justify-between text-xs text-muted-foreground mt-3">
                <span>Last updated: {item.last_updated ? new Date(item.last_updated).toLocaleDateString() : 'N/A'}</span>
                <span>Location: {item.restaurant_location_id || 'N/A'}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
