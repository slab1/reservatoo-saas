
import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';
import { Table as TableType } from '@/api/types';
import { errorTracker } from '@/utils/error-tracking';

// Export the Table type for use in other files
export type Table = TableType;

export const tableApi = {
  getAll: async (): Promise<Table[]> => {
    try {
      const { data, error } = await supabase
        .from('tables')
        .select(`
          *,
          restaurant_location:restaurant_location_id (
            id,
            name,
            address
          )
        `);

      if (error) throw error;
      return data || [];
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
        .select(`
          *,
          restaurant_location:restaurant_location_id (
            id,
            name,
            address
          )
        `)
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      return data;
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
      
      const { data, error } = await supabase
        .from('tables')
        .select(`
          *,
          restaurant_location:restaurant_location_id (
            id,
            name,
            address
          )
        `)
        .eq('restaurant_location_id', locationId);

      if (error) throw error;
      return data || [];
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_tables_by_location_id',
        locationId
      });
      handleApiError(error);
      return [];
    }
  },
  
  getAvailableTables: async (locationId: string, date: string, time: string, partySize: number): Promise<Table[]> => {
    try {
      if (!locationId || !date || !time || !partySize) {
        errorTracker.captureError(
          new Error("Missing parameters in getAvailableTables"),
          'warning',
          {
            context: 'get_available_tables_validation',
            locationId,
            date,
            time,
            partySize
          }
        );
        return [];
      }
      
      // Use the new database function to get available tables
      const { data, error } = await supabase
        .rpc('get_available_tables', {
          p_location_id: locationId,
          p_date: date,
          p_time: time,
          p_party_size: partySize
        });

      if (error) {
        errorTracker.captureError(error, 'error', {
          context: 'get_available_tables_rpc',
          locationId,
          date,
          time,
          partySize
        });
        throw error;
      }
      
      // Transform the partial data to include missing properties
      const transformedData = (data || []).map((table: any) => ({
        ...table,
        is_available: true, // These are available by definition from the function
        created_at: new Date().toISOString(), // Default values for missing properties
        updated_at: new Date().toISOString()
      })) as Table[];
      
      return transformedData;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_available_tables',
        locationId,
        date,
        time,
        partySize
      });
      handleApiError(error);
      return [];
    }
  },
  
  create: async (table: Omit<Table, 'id' | 'created_at' | 'updated_at'>): Promise<Table | null> => {
    try {
      const { data, error } = await supabase
        .from('tables')
        .insert(table)
        .select()
        .single();

      if (error) throw error;
      return data;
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
        .update(table)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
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
