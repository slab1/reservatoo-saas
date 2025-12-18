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
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const inventoryApi = {
  async getAll(): Promise<InventoryItem[]> {
    try {
      const { data, error } = await (supabase as any).from('inventory').select('*');
      if (error) throw error;
      return data as InventoryItem[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },
  async getById(id: string): Promise<InventoryItem | null> {
    try {
      const { data, error } = await (supabase as any).from('inventory').select('*').eq('id', id).single();
      if (error) throw error;
      return data as InventoryItem;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },
  async create(item: Omit<InventoryItem, 'id' | 'created_at' | 'updated_at'>): Promise<InventoryItem | null> {
    try {
      const { data, error } = await (supabase as any).from('inventory').insert(item).select().single();
      if (error) throw error;
      return data as InventoryItem;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },
  async update(id: string, updates: Partial<InventoryItem>): Promise<InventoryItem | null> {
    try {
      const { data, error } = await (supabase as any).from('inventory').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data as InventoryItem;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },
  async delete(id: string): Promise<boolean> {
    try {
      const { error } = await (supabase as any).from('inventory').delete().eq('id', id);
      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },
};
