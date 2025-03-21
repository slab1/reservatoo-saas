import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Restaurant, RestaurantLocation } from "./types";

type RestaurantFromDb = Omit<Restaurant, "price"> & { price: string };

const mapRestaurantFromDb = (item: RestaurantFromDb): Restaurant => ({
  ...item,
  price: "",
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

const withDefaults = (
  restaurant: Partial<Restaurant>
): Partial<Restaurant> => ({
  id: restaurant.id,
  name: restaurant.name || "",
  imageUrl: restaurant.imageUrl || "",
  cuisine: restaurant.cuisine || "",
  price: restaurant.price || "",
  rating: restaurant.rating || 0,
  description: restaurant.description || "",
  opening_hours: restaurant.opening_hours || [],
  features: restaurant.features || [],
  createdAt: restaurant.createdAt || new Date().toISOString(),
  updatedAt: restaurant.updatedAt || new Date().toISOString(),
  adminId: restaurant.adminId || "",
});

// ✅ Fixed function: Ensures it receives a Promise
const fetchRestaurantData = async <T>(
  query: Promise<{ data: T | null; error: unknown }>
): Promise<T> => {
  const { data, error } = await query;
  if (error) throw new Error(`Supabase error: ${JSON.stringify(error)}`);
  if (!data) throw new Error("No data returned");
  return data;
};

export const restaurantApi = {
  getAll: async (): Promise<Restaurant[]> => {
    try {
      const data = await fetchRestaurantData(
        supabase
          .from("restaurants")
          .select("*, locations:restaurant_locations(*)") // ✅ Fix: `select()` returns a PostgrestFilterBuilder, but `fetchRestaurantData()` expects a Promise. We now await it.
      );
      return data.map(mapRestaurantFromDb);
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string): Promise<Restaurant> => {
    try {
      const data = await fetchRestaurantData(
        supabase
          .from("restaurants")
          .select("*, locations:restaurant_locations(*)")
          .eq("id", id)
          .single() // ✅ Fix: `.single()` ensures it resolves to a Promise
      );
      return mapRestaurantFromDb(data as RestaurantFromDb);
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (restaurant: Partial<Restaurant>): Promise<Restaurant> => {
    try {
      const data = await fetchRestaurantData(
        supabase
          .from("restaurants")
          .insert(withDefaults(restaurant))
          .select()
          .single() // ✅ Fix: Ensures it resolves to a Promise
      );
      return mapRestaurantFromDb(data as RestaurantFromDb);
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (
    id: string,
    updates: Partial<Restaurant>
  ): Promise<Restaurant> => {
    try {
      const data = await fetchRestaurantData(
        supabase
          .from("restaurants")
          .update({
            ...updates,
            price: updates.price?.toString() || "",
            updated_at: new Date().toISOString(),
          })
          .eq("id", id)
          .select()
          .single() // ✅ Fix: Ensures it resolves to a Promise
      );
      return data as Restaurant;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string): Promise<boolean> => {
    try {
      await fetchRestaurantData(
        supabase.from("restaurants").delete().eq("id", id) // ✅ Fix: Ensures it resolves to a Promise
      );
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  },
};
