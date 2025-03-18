
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Table } from "./types";

export const tableApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("tables")
        .select("*, restaurant_locations(*)");
      
      if (error) throw error;
      
      return data as Table[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByLocation: async (locationId: string) => {
    try {
      const { data, error } = await supabase
        .from("tables")
        .select("*")
        .eq("restaurant_location_id", locationId);
      
      if (error) throw error;
      
      return data as Table[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getAvailableTables: async (locationId: string, date: string, time: string, partySize: number) => {
    try {
      // First get all tables at this location with sufficient capacity
      const { data: allTables, error: tablesError } = await supabase
        .from("tables")
        .select("*")
        .eq("restaurant_location_id", locationId)
        .gte("capacity", partySize)
        .eq("is_available", true);
      
      if (tablesError) throw tablesError;
      
      if (!allTables || allTables.length === 0) {
        return [];
      }
      
      // Then filter out tables that are already reserved at this time
      const tableIds = allTables.map(table => table.id);
      
      const { data: reservations, error: reservationsError } = await supabase
        .from("reservations")
        .select("table_id")
        .eq("reservation_date", date)
        .eq("reservation_time", time)
        .in("table_id", tableIds)
        .neq("status", "cancelled");
      
      if (reservationsError) throw reservationsError;
      
      // Filter out tables that are already reserved
      const reservedTableIds = new Set((reservations || []).map(r => r.table_id));
      const availableTables = allTables.filter(table => !reservedTableIds.has(table.id));
      
      return availableTables as Table[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (tableData: Partial<Table>) => {
    try {
      const { data, error } = await supabase
        .from("tables")
        .insert(tableData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Table;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, tableData: Partial<Table>) => {
    try {
      const { data, error } = await supabase
        .from("tables")
        .update(tableData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Table;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("tables")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};
