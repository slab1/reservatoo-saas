
-- Enable RLS for storage.objects if not already enabled
-- ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Create buckets if they don't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('restaurant-images', 'restaurant-images', true)
ON CONFLICT (id) DO NOTHING;

-- POLICIES FOR AVATARS BUCKET
-- Allow public access to read avatars
CREATE POLICY "Public Access to Avatars" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

-- Allow users to upload their own avatar
CREATE POLICY "Users can upload their own avatar" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' AND 
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to update their own avatar
CREATE POLICY "Users can update their own avatar" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars' AND 
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- Allow users to delete their own avatar
CREATE POLICY "Users can delete their own avatar" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars' AND 
    (storage.foldername(name))[1] = auth.uid()::text
  );


-- POLICIES FOR RESTAURANT-IMAGES BUCKET
-- Allow public access to read restaurant images
CREATE POLICY "Public Access to Restaurant Images" ON storage.objects
  FOR SELECT USING (bucket_id = 'restaurant-images');

-- Allow admins and staff to upload restaurant images
CREATE POLICY "Staff can upload restaurant images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'restaurant-images' AND (
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid() AND role IN ('admin', 'superadmin')
      ) OR
      EXISTS (
        SELECT 1 FROM public.restaurant_staff
        WHERE user_id = auth.uid()
      )
    )
  );

-- Allow admins and staff to update restaurant images
CREATE POLICY "Staff can update restaurant images" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'restaurant-images' AND (
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid() AND role IN ('admin', 'superadmin')
      ) OR
      EXISTS (
        SELECT 1 FROM public.restaurant_staff
        WHERE user_id = auth.uid()
      )
    )
  );

-- Allow admins and staff to delete restaurant images
CREATE POLICY "Staff can delete restaurant images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'restaurant-images' AND (
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid() AND role IN ('admin', 'superadmin')
      ) OR
      EXISTS (
        SELECT 1 FROM public.restaurant_staff
        WHERE user_id = auth.uid()
      )
    )
  );
