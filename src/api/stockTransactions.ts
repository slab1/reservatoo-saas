import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';

export interface StockTransaction {
  id: string;
  ingredient_id: string;
  change: number;
  reason?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const stockTransactionsApi = {
  async getRecent(limit = 5): Promise<StockTransaction[]> {
    try {
      const { data, error } = await supabase
        .from('stock_transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data as StockTransaction[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },
  // Add more CRUD methods as needed
};
