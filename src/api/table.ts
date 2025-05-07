
<<<<<<< HEAD
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Table } from "./types";
export type { Table };
=======
import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';
import { Table as TableType } from '@/api/types';

// Export the Table type for use in other files
export type Table = TableType;
>>>>>>> 531d139ff3527dd0868dc2ada1c331bbc5cf797a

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
      return handleApiError(error);
    }
  },
  
  getById: async (id: string): Promise<Table | null> => {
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
        `)
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getByLocationId: async (locationId: string): Promise<Table[]> => {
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
        `)
        .eq('restaurant_location_id', locationId);

      if (error) throw error;
      return data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getAvailableTables: async (locationId: string, date: string, time: string, partySize: number): Promise<Table[]> => {
    try {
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
      return handleApiError(error);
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
      return handleApiError(error);
    }
  },
  
  update: async (id: string, table: Partial<Table>): Promise<Table | null> => {
    try {
      const { data, error } = await supabase
        .from('tables')
        .update(table)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  delete: async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('tables')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};

