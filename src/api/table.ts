import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';
import { Table as TableType, HandleApiErrorReturnType } from '@/api/types';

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
      console.error("Error fetching all tables:", error);
 return handleApiError(error, null) as any as Table[];
    }
  },
  
  getById: async (id: string): Promise<Table | null> => {
    try {
      if (!id) {
        console.warn("getById called with empty id");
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
      console.error(`Error fetching table by id ${id}:`, error);
 return handleApiError(error, null) as any as Table | null;
    }
  },
  
  getByLocationId: async (locationId: string): Promise<Table[]> => {
    try {
      if (!locationId) {
        console.warn("getByLocationId called with empty locationId");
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
      console.error(`Error fetching tables by location id ${locationId}:`, error);
 return handleApiError(error, null) as any as Table[];
    }
  },
  
  getAvailableTables: async (locationId: string, date: string, time: string, partySize: number): Promise<Table[]> => {
    try {
      if (!locationId || !date || !time || !partySize) {
        console.warn("Missing parameters in getAvailableTables:", { locationId, date, time, partySize });
        return [];
      }
      
      // This endpoint would typically call a server function to check availability
      // For demonstration, we'll simulate by returning all tables at the location 
      // that have capacity >= party size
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
        .eq('restaurant_location_id', locationId)
        .gte('capacity', partySize)
        .eq('is_available', true);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Error fetching available tables:", error);
 return handleApiError(error, null) as any as Table[];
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
      console.error("Error creating table:", error);
 return handleApiError(error, null) as any as Table | null;
    }
  },
  
  update: async (id: string, table: Partial<Table>): Promise<Table | null> => {
    try {
      if (!id) {
        console.warn("update called with empty id");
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
      console.error(`Error updating table ${id}:`, error);
 return handleApiError(error, null) as any as Table | null;
    }
  },
  
  delete: async (id: string): Promise<boolean> => {
    try {
      if (!id) {
        console.warn("delete called with empty id");
        return false;
      }
      
      const { error } = await supabase
        .from('tables')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error(`Error deleting table ${id}:`, error);
 return handleApiError(error, null) as any as boolean;
    }
  }
};

