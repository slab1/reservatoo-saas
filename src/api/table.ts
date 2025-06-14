
import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';
import { Table as TableType } from '@/api/types';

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
      handleApiError(error);
      return [];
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
      handleApiError(error);
      return null;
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
      handleApiError(error);
      return [];
    }
  },
  
  getAvailableTables: async (locationId: string, date: string, time: string, partySize: number): Promise<Table[]> => {
    try {
      if (!locationId || !date || !time || !partySize) {
        console.warn("Missing parameters in getAvailableTables:", { locationId, date, time, partySize });
        return [];
      }
      
      console.log("Checking availability for:", { locationId, date, time, partySize });
      
      // Use the new database function to get available tables
      const { data, error } = await supabase
        .rpc('get_available_tables', {
          p_location_id: locationId,
          p_date: date,
          p_time: time,
          p_party_size: partySize
        });

      if (error) {
        console.error("Error calling get_available_tables function:", error);
        throw error;
      }

      console.log("Available tables from database:", data);
      
      // Transform the partial data to include missing properties
      const transformedData = (data || []).map((table: any) => ({
        ...table,
        is_available: true, // These are available by definition from the function
        created_at: new Date().toISOString(), // Default values for missing properties
        updated_at: new Date().toISOString()
      })) as Table[];
      
      return transformedData;
    } catch (error) {
      console.error("Error fetching available tables:", error);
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
      console.error("Error creating table:", error);
      handleApiError(error);
      return null;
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
      handleApiError(error);
      return null;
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
      handleApiError(error);
      return false;
    }
  }
};
