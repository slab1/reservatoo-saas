
import { supabase } from "./client";

export const ensureStorageBuckets = async () => {
  try {
    // Check if bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(bucket => bucket.name === 'restaurant-images');
    
    // Only try to create if it doesn't exist and user has permission
    if (!bucketExists) {
      try {
        // Create the bucket
        const { data, error } = await supabase.storage.createBucket('restaurant-images', {
          public: true,
          fileSizeLimit: 10485760 // 10MB
        });
        
        if (error) throw error;
        console.log('Created restaurant-images bucket:', data);
      } catch (storageError) {
        // Don't throw if it's a permission error, just log it
        // This allows the app to continue working even if bucket creation fails
        console.warn('Unable to create storage bucket (may require admin privileges):', storageError);
      }
    }
  } catch (error) {
    console.error('Error checking storage buckets:', error);
    // Don't throw the error to prevent app from crashing
  }
};
