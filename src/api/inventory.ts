import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';

// Types for inventory
export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  min_stock: number;
  max_stock?: number;
  unit_cost?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  location_id?: string;
}

export const inventoryApi = {
  async getAll(): Promise<InventoryItem[]> {
    try {
      const { data, error } = await (supabase as any)
        .from('ingredients')
        .select(`
          *,
          stock_levels (
            current_quantity,
            location_id,
            unit_cost
          )
        `);
      
      if (error) throw error;

      return (data || []).map((item: any) => {
        const stock = item.stock_levels?.[0] || { current_quantity: 0, unit_cost: 0 };
        return {
          id: item.id,
          name: item.name,
          category: item.category || 'Uncategorized',
          quantity: stock.current_quantity,
          unit: item.unit,
          min_stock: item.reorder_threshold || 0,
          max_stock: item.max_stock || 0,
          unit_cost: stock.unit_cost,
          is_active: item.is_active !== false,
          created_at: item.created_at,
          updated_at: item.updated_at,
          location_id: stock.location_id
        };
      });
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  async getById(id: string): Promise<InventoryItem | null> {
    try {
      const { data, error } = await (supabase as any)
        .from('ingredients')
        .select(`
          *,
          stock_levels (
            current_quantity,
            location_id,
            unit_cost
          )
        `)
        .eq('id', id)
        .single();
      
      if (error) throw error;

      const stock = data.stock_levels?.[0] || { current_quantity: 0, unit_cost: 0 };
      return {
        id: data.id,
        name: data.name,
        category: data.category || 'Uncategorized',
        quantity: stock.current_quantity,
        unit: data.unit,
        min_stock: data.reorder_threshold || 0,
        max_stock: data.max_stock || 0,
        unit_cost: stock.unit_cost,
        is_active: data.is_active !== false,
        created_at: data.created_at,
        updated_at: data.updated_at,
        location_id: stock.location_id
      };
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  async create(item: Omit<InventoryItem, 'id' | 'created_at' | 'updated_at'>): Promise<InventoryItem | null> {
    try {
      // 1. Insert into ingredients
      const { data: ingredient, error: ingError } = await (supabase as any)
        .from('ingredients')
        .insert([{
          name: item.name,
          category: item.category,
          unit: item.unit,
          reorder_threshold: item.min_stock,
          is_active: item.is_active
        }])
        .select()
        .single();

      if (ingError) throw ingError;

      // 2. Initialize stock_levels
      const { data: stock, error: stockError } = await (supabase as any)
        .from('stock_levels')
        .insert([{
          ingredient_id: ingredient.id,
          current_quantity: item.quantity,
          unit_cost: item.unit_cost || 0,
          location_id: item.location_id || 'default'
        }])
        .select()
        .single();

      if (stockError) throw stockError;

      return {
        ...item,
        id: ingredient.id,
        created_at: ingredient.created_at,
        updated_at: ingredient.updated_at,
        quantity: stock.current_quantity,
        unit_cost: stock.unit_cost,
        location_id: stock.location_id
      };
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  async update(id: string, updates: Partial<InventoryItem>): Promise<InventoryItem | null> {
    try {
      // Update ingredients table
      const ingredientUpdates: any = {};
      if (updates.name) ingredientUpdates.name = updates.name;
      if (updates.category) ingredientUpdates.category = updates.category;
      if (updates.unit) ingredientUpdates.unit = updates.unit;
      if (updates.min_stock !== undefined) ingredientUpdates.reorder_threshold = updates.min_stock;
      if (updates.is_active !== undefined) ingredientUpdates.is_active = updates.is_active;

      if (Object.keys(ingredientUpdates).length > 0) {
        const { error: ingError } = await (supabase as any)
          .from('ingredients')
          .update(ingredientUpdates)
          .eq('id', id);
        if (ingError) throw ingError;
      }

      // Update stock_levels table if quantity or unit_cost is provided
      const stockUpdates: any = {};
      if (updates.quantity !== undefined) stockUpdates.current_quantity = updates.quantity;
      if (updates.unit_cost !== undefined) stockUpdates.unit_cost = updates.unit_cost;

      if (Object.keys(stockUpdates).length > 0) {
        const { error: stockError } = await (supabase as any)
          .from('stock_levels')
          .update(stockUpdates)
          .eq('ingredient_id', id);
        if (stockError) throw stockError;
      }

      return await this.getById(id);
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      // Due to cascade delete, deleting from ingredients should be enough
      const { error } = await (supabase as any).from('ingredients').delete().eq('id', id);
      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },
};
