
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

// Error handling helper
const handleApiError = (error: unknown) => {
  console.error("API Error:", error);
  toast.error("An error occurred while connecting to the server.");
  return Promise.reject(error);
};

// Type definitions for our models
export type UserRole = 'superadmin' | 'admin' | 'manager' | 'staff' | 'user';

export type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  created_at: string;
  updated_at: string;
};

export type Restaurant = {
  id: string;
  name: string;
  description?: string;
  image_url?: string;
  created_at: string;
  updated_at: string;
  locations?: RestaurantLocation[];
};

export type RestaurantLocation = {
  id: string;
  restaurant_id: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  email?: string;
  operating_hours?: Record<string, string>;
  created_at: string;
  updated_at: string;
  restaurant?: Restaurant;
  tables?: Table[];
};

export type Table = {
  id: string;
  restaurant_location_id: string;
  table_number: string;
  capacity: number;
  is_available: boolean;
  section?: string;
  created_at: string;
  updated_at: string;
  location?: RestaurantLocation;
};

export type MenuItem = {
  id: string;
  name: string;
  description?: string;
  price: number;
  image_url?: string;
  category_id?: string;
  is_available: boolean;
  created_at: string;
  updated_at: string;
  category?: MenuCategory;
};

export type MenuCategory = {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
  items?: MenuItem[];
};

export type Reservation = {
  id: string;
  user_id: string;
  restaurant_location_id?: string;
  table_id?: string;
  reservation_date: string;
  reservation_time: string;
  party_size: number;
  status: string;
  special_requests?: string;
  created_at: string;
  updated_at: string;
  user?: Profile;
  location?: RestaurantLocation;
  table?: Table;
};

// Auth API calls
export const authApi = {
  login: async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) throw error;
      
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
    
  signup: async (email: string, password: string, firstName: string, lastName: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });
      
      if (error) throw error;
      
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
    
  logout: async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getCurrentUser: async () => {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      return data.user;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getUserRole: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .single();
      
      if (error) throw error;
      
      return data.role as UserRole;
    } catch (error) {
      return handleApiError(error);
    }
  }
};

// Profile API calls
export const profileApi = {
  getById: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      
      if (error) throw error;
      
      return data as Profile;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  update: async (userId: string, profileData: Partial<Profile>) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update(profileData)
        .eq("id", userId)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Profile;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      
      return data as Profile[];
    } catch (error) {
      return handleApiError(error);
    }
  }
};

// Restaurant API calls
export const restaurantApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select("*, restaurant_locations(*)");
      
      if (error) throw error;
      
      return data as Restaurant[];
    } catch (error) {
      return handleApiError(error);
    }
  },
    
  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select("*, restaurant_locations(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as Restaurant;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (restaurantData: Partial<Restaurant>) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .insert(restaurantData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Restaurant;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, restaurantData: Partial<Restaurant>) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .update(restaurantData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Restaurant;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("restaurants")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};

// Restaurant Location API calls
export const locationApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .select("*, restaurants(*), tables(*)");
      
      if (error) throw error;
      
      return data as RestaurantLocation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByRestaurant: async (restaurantId: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .select("*, tables(*)")
        .eq("restaurant_id", restaurantId);
      
      if (error) throw error;
      
      return data as RestaurantLocation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .select("*, restaurants(*), tables(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (locationData: Partial<RestaurantLocation>) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .insert(locationData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, locationData: Partial<RestaurantLocation>) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .update(locationData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("restaurant_locations")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};

// Table API calls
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

// Menu Category API calls
export const menuCategoryApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("menu_categories")
        .select("*, menu_items(*)");
      
      if (error) throw error;
      
      return data as MenuCategory[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("menu_categories")
        .select("*, menu_items(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as MenuCategory;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (categoryData: Partial<MenuCategory>) => {
    try {
      const { data, error } = await supabase
        .from("menu_categories")
        .insert(categoryData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as MenuCategory;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, categoryData: Partial<MenuCategory>) => {
    try {
      const { data, error } = await supabase
        .from("menu_categories")
        .update(categoryData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as MenuCategory;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("menu_categories")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};

// Menu Item API calls
export const menuItemApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, menu_categories(*)");
      
      if (error) throw error;
      
      return data as MenuItem[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByCategory: async (categoryId: string) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .eq("category_id", categoryId);
      
      if (error) throw error;
      
      return data as MenuItem[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, menu_categories(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as MenuItem;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (itemData: Partial<MenuItem>) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .insert(itemData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as MenuItem;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, itemData: Partial<MenuItem>) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .update(itemData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as MenuItem;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("menu_items")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};

// Reservation API calls
export const reservationApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, profiles(*), restaurant_locations(*), tables(*)");
      
      if (error) throw error;
      
      return data as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByUser: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, restaurant_locations(*), tables(*)")
        .eq("user_id", userId)
        .order("reservation_date", { ascending: false });
      
      if (error) throw error;
      
      return data as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByRestaurantLocation: async (locationId: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, profiles(*), tables(*)")
        .eq("restaurant_location_id", locationId)
        .order("reservation_date", { ascending: true });
      
      if (error) throw error;
      
      return data as Reservation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .select("*, profiles(*), restaurant_locations(*), tables(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (reservationData: Partial<Reservation>) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .insert(reservationData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, reservationData: Partial<Reservation>) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update(reservationData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  cancel: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("reservations")
        .update({ status: "cancelled" })
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Reservation;
    } catch (error) {
      return handleApiError(error);
    }
  }
};

export default {
  auth: authApi,
  profile: profileApi,
  restaurant: restaurantApi,
  location: locationApi,
  table: tableApi,
  menuCategory: menuCategoryApi,
  menuItem: menuItemApi,
  reservation: reservationApi,
};
