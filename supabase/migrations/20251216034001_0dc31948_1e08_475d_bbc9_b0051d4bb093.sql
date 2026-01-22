-- Drop the existing SELECT policy
DROP POLICY IF EXISTS "Anyone can view active restaurants" ON restaurants;

-- Create new SELECT policy that allows both anonymous and authenticated users
CREATE POLICY "Anyone can view active restaurants" 
ON restaurants 
FOR SELECT 
TO public, anon
USING (is_active = true);

-- Update the block anonymous policy to only block write operations (INSERT, UPDATE, DELETE)
DROP POLICY IF EXISTS "Block anonymous access" ON restaurants;

CREATE POLICY "Block anonymous write access" 
ON restaurants 
FOR INSERT 
TO anon 
WITH CHECK (false);

CREATE POLICY "Block anonymous update access" 
ON restaurants 
FOR UPDATE 
TO anon 
USING (false);

CREATE POLICY "Block anonymous delete access" 
ON restaurants 
FOR DELETE 
TO anon 
USING (false);