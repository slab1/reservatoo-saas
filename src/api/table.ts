
import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';
import { Table as TableType } from '@/api/types';
import { errorTracker } from '@/utils/error-tracking';

// Export the Table type for use in other files
export type Table = TableType;

export const tableApi = {
  getAll: async (): Promise<Table[]> => {
    try {
      // tables table doesn't have restaurant_location_id relation
      const { data, error } = await supabase
        .from('tables')
        .select('*');

      if (error) throw error;
      return (data || []) as unknown as Table[];
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_all_tables'
      });
      handleApiError(error);
      return [];
    }
  },
  
  getById: async (id: string): Promise<Table | null> => {
    try {
      if (!id) {
        errorTracker.captureError(
          new Error("getById called with empty id"),
          'warning',
          { context: 'get_table_by_id_validation' }
        );
        return null;
      }
      
      const { data, error } = await supabase
        .from('tables')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      return data as unknown as Table | null;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_table_by_id',
        tableId: id
      });
      handleApiError(error);
      return null;
    }
  },
  
  getByLocationId: async (locationId: string): Promise<Table[]> => {
    try {
      if (!locationId) {
        errorTracker.captureError(
          new Error("getByLocationId called with empty locationId"),
          'warning',
          { context: 'get_tables_by_location_validation' }
        );
        return [];
      }
      
      // Use restaurant_id since restaurant_location_id doesn't exist
      const { data, error } = await supabase
        .from('tables')
        .select('*')
        .eq('restaurant_id', locationId);

      if (error) throw error;
      return (data || []) as unknown as Table[];
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_tables_by_location_id',
        locationId
      });
      handleApiError(error);
      return [];
    }
  },
  
  getAvailableTables: async (
    location_id: string,
    reservation_date: string,
    reservation_time: string,
    party_size: number
  ) => {
    try {
      const { data, error } = await supabase.rpc('get_available_tables', {
        p_location_id: location_id,
        p_reservation_date: reservation_date,
        p_reservation_time: reservation_time,
        p_party_size: party_size,
      });

      if (error) throw error;
      return data || [];
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_available_tables',
        location_id,
        reservation_date,
        reservation_time,
        party_size
      });
      handleApiError(error);
      return [];
    }
  },
  
  create: async (table: Omit<Table, 'id' | 'created_at' | 'updated_at'>): Promise<Table | null> => {
    try {
      const { data, error } = await supabase
        .from('tables')
        .insert(table as any)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as Table;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'create_table',
        table
      });
      handleApiError(error);
      return null;
    }
  },
  
  update: async (id: string, table: Partial<Table>): Promise<Table | null> => {
    try {
      if (!id) {
        errorTracker.captureError(
          new Error("update called with empty id"),
          'warning',
          { context: 'update_table_validation' }
        );
        return null;
      }
      
      const { data, error } = await supabase
        .from('tables')
        .update(table as any)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as Table;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'update_table',
        tableId: id
      });
      handleApiError(error);
      return null;
    }
  },
  
  delete: async (id: string): Promise<boolean> => {
    try {
      if (!id) {
        errorTracker.captureError(
          new Error("delete called with empty id"),
          'warning',
          { context: 'delete_table_validation' }
        );
        return false;
      }
      
      const { error } = await supabase
        .from('tables')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return true;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'delete_table',
        tableId: id
      });
      handleApiError(error);
      return false;
    }
  }
};
