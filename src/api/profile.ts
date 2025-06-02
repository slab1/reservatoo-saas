
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Profile } from "./types";

// Define the expected structure of Supabase response for profiles
interface ProfileFromDb {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  created_at: string;
  updated_at: string;
}

// Convert database format to frontend Profile format
const mapProfileData = (data: ProfileFromDb): Profile => ({
  id: data.id,
  email: data.email,
  first_name: data.first_name,
  last_name: data.last_name,
  phone: data.phone || "",
  created_at: data.created_at,
  updated_at: data.updated_at,
  address: "", // Add default empty address
});

export const profileApi = {
  getById: async (
    userId: string
  ): Promise<Profile | null> => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, email, first_name, last_name, phone, created_at, updated_at"
        )
        .eq("id", userId)
        .single();

      if (error) throw error;

      return mapProfileData(data as ProfileFromDb); // Explicitly cast data to ProfileFromDb
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  update: async (
    userId: string,
    profileData: Partial<Profile>
  ): Promise<Profile | null> => {
    try {
      const updatedData = {
        first_name: profileData.first_name,
        last_name: profileData.last_name,
        phone: profileData.phone,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("profiles")
        .update(updatedData)
        .eq("id", userId)
        .select(
          "id, email, first_name, last_name, phone, created_at, updated_at"
        )
        .single();

      if (error) throw error;

      return mapProfileData(data as ProfileFromDb);
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  getAll: async (): Promise<Profile[]> => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, email, first_name, last_name, phone, created_at, updated_at"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data as ProfileFromDb[]).map(mapProfileData); // Ensure data is correctly typed
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },
};
