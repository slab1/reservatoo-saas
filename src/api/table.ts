
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Table } from "./types";

export const tableApi = {
  getByLocationId: async (locationId: string) => {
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
  
  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("tables")
        .select("*, location:restaurant_locations(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as Table;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getAvailable: async (locationId: string, date: string, time: string) => {
    try {
      // Get all tables for the location
      const { data: allTables, error: tablesError } = await supabase
        .from("tables")
        .select("*")
        .eq("restaurant_location_id", locationId)
        .eq("is_available", true);
      
      if (tablesError) throw tablesError;
      
      // Get reserved tables for the time slot
      const { data: reservedTables, error: reservationsError } = await supabase
        .from("reservations")
        .select("table_id")
        .eq("restaurant_location_id", locationId)
        .eq("reservation_date", date)
        .eq("reservation_time", time)
        .not("status", "eq", "cancelled");
      
      if (reservationsError) throw reservationsError;
      
      // Filter out reserved tables
      const reservedTableIds = reservedTables.map(r => r.table_id);
      const availableTables = allTables.filter(table => !reservedTableIds.includes(table.id));
      
      return availableTables as Table[];
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  create: async (table: {
    restaurant_location_id: string,
    table_number: string,
    capacity: number,
    is_available?: boolean,
    section?: string
  }) => {
    try {
      const { data, error } = await supabase
        .from("tables")
        .insert(table)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Table;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  update: async (id: string, updates: {
    table_number?: string,
    capacity?: number,
    is_available?: boolean,
    section?: string
  }) => {
    try {
      const { data, error } = await supabase
        .from("tables")
        .update(updates)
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
