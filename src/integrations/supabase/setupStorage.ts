
import { supabase } from "./client";

export const ensureStorageBuckets = async () => {
  try {
    // Check if bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some(bucket => bucket.name === 'restaurant-images');
    
    if (!bucketExists) {
      // Create the bucket
      const { data, error } = await supabase.storage.createBucket('restaurant-images', {
        public: true,
        fileSizeLimit: 10485760 // 10MB
      });
      
      if (error) throw error;
      console.log('Created restaurant-images bucket:', data);
    }
  } catch (error) {
    console.error('Error setting up storage buckets:', error);
  }
};
