
import { supabase } from "./client";

export const ensureStorageBuckets = async () => {
  try {
    // Check if bucket exists
    const { data: buckets, error: listBucketsError } = await supabase.storage.listBuckets();

    if (listBucketsError) {
      if (listBucketsError.message.includes("new row violates row-level security policy")) {
        console.warn("Row-level security policy violation when listing buckets, continuing without bucket creation.");
        return;
      }
      throw listBucketsError;
    }
    const bucketExists = buckets?.some(bucket => bucket.name === 'restaurant-images');
    
    // Only try to create if it doesn't exist and user has permission
    if (!bucketExists) {
      try {
        // Create the bucket
        const { data, error } = await supabase.storage.createBucket('restaurant-images', {
          public: true,
          fileSizeLimit: 10485760 // 10MB
        });
        
         if (error) {
          // Throw error if user doesn't have permission to create the bucket
          if(error.message.includes("insufficient_privileges")) {
            throw new Error("Insufficient privileges to create storage bucket: restaurant-images");
          } else if(error.message.includes("The resource already exists")){
            // Don't throw an error if the bucket already exists
            console.warn("Bucket 'restaurant-images' already exists. Continuing.");
          }
          else {
            throw error;
          }


        }
        console.log('Created restaurant-images bucket:', data);
      } catch (storageError) { 
        // Log and re-throw the storage-specific error
        console.error('Storage bucket creation failed:', storageError);
        throw storageError; 
      }
    }
  } catch (error) {
    // Already logged in the inner catch or above, but we log the final failure here
    console.error('Error in ensureStorageBuckets:', error);
    throw error;
  }
};
