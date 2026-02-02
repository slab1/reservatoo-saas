import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";

export const storageApi = {
  /**
   * Upload a file to a specific bucket and path
   */
  uploadFile: async (
    bucket: string,
    path: string,
    file: File,
    options: { upsert?: boolean } = { upsert: true }
  ) => {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(path, file, options);

      if (error) {
        handleApiError(error, { showToast: false });
        throw error;
      }

      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(path);

      return { data, publicUrl };
    } catch (error) {
      console.error("Storage upload error:", error);
      throw error;
    }
  },

  /**
   * Delete a file from a bucket
   */
  deleteFile: async (bucket: string, path: string) => {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .remove([path]);

      if (error) {
        handleApiError(error, { showToast: false });
        throw error;
      }

      return true;
    } catch (error) {
      console.error("Storage delete error:", error);
      throw error;
    }
  },

  /**
   * Get a public URL for a file
   */
  getPublicUrl: (bucket: string, path: string) => {
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(path);
    return publicUrl;
  },

  /**
   * Extract path from a public URL
   */
  extractPathFromUrl: (url: string, bucket: string) => {
    if (!url) return null;
    const parts = url.split(`${bucket}/`);
    if (parts.length < 2) return null;
    return parts[1].split('?')[0]; // Remove query params if any
  }
};
