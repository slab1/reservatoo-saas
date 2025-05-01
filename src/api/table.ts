
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Table } from "./types";

// Export the Table type for use in other files
export type { Table };
export type TableResponse = Table;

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

  getByLocation: async (location_id: string) => {
    try {
      const { data, error } = await supabase
        .from("tables")
        .select("*")
        .eq("restaurant_location_id", location_id);

      if (error) throw error;

      return data as Table[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getAvailable: async (
    location_id: string,
    date: string,
    time: string,
    partySize: number
  ) => {
    try {
      const { data: allTables, error: tablesError } = await supabase
        .from("tables")
        .select("*")
        .eq("restaurant_location_id", location_id)
        .gte("capacity", partySize)
        .eq("is_available", true);

      if (tablesError) throw tablesError;

      if (!allTables || allTables.length === 0) {
        return [];
      }

      const tableIds = allTables.map((table) => table.id);

      const { data: reservations, error: reservationsError } = await supabase
        .from("reservations")
        .select("table_id")
        .eq("reservation_date", date)
        .eq("reservation_time", time)
        .in("table_id", tableIds)
        .neq("status", "cancelled");

      if (reservationsError) throw reservationsError;

      const reservedTableIds = new Set(
        (reservations || []).map((r) => r.table_id)
      );
      const availableTables = allTables.filter(
        (table) => !reservedTableIds.has(table.id)
      );

      return availableTables as Table[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getAvailableTables: async (
    location_id: string,
    date: string,
    time: string,
    partySize: number
  ) => {
    return tableApi.getAvailable(location_id, date, time, partySize);
  },

  create: async (tableData: Partial<Table>) => {
    try {
      if (
        !tableData.capacity ||
        !tableData.restaurant_location_id ||
        !tableData.table_number
      ) {
        throw new Error(
          "Missing required fields: capacity, restaurant_location_id, table_number"
        );
      }

      const validTableData = {
        capacity: tableData.capacity,
        restaurant_location_id: tableData.restaurant_location_id,
        table_number: tableData.table_number.toString(),
        section: tableData.section ?? null,
        is_available: tableData.is_available ?? true,
        created_at: tableData.created_at ?? new Date().toISOString(),
        updated_at: tableData.updated_at ?? new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("tables")
        .insert(validTableData)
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
      const validTableData = {
        ...tableData,
        table_number: tableData.table_number?.toString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("tables")
        .update(validTableData)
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
      const { error } = await supabase.from("tables").delete().eq("id", id);

      if (error) throw error;

      return true;
    } catch (error) {
      return handleApiError(error);
    }
  },
};
