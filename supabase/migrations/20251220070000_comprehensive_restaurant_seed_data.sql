-- Comprehensive seed data for restaurants with all new functionalities
-- This includes payment settings, enhanced restaurant data, locations, tables, etc.

-- First, let's update any existing restaurants with the new fields
UPDATE public.restaurants
SET
  timezone = 'UTC',
  booking_settings = '{
    "min_party_size": 1,
    "max_party_size": 20,
    "booking_window_days": 30,
    "min_advance_hours": 1
  }'::jsonb,
  social_media_links = '{}'::jsonb,
  amenities = ARRAY['wifi', 'parking'],
  dress_code = 'casual',
  parking_info = 'Street parking available',
  average_meal_duration = '90 minutes'::interval,
  cancellation_policy = '{
    "free_until": 24,
    "charge_percentage": 50
  }'::jsonb,
  deposit_required = false,
  auto_confirm_bookings = true,
  updated_at = now()
WHERE id IS NOT NULL;

-- Add comprehensive restaurant seed data
INSERT INTO public.restaurants (
  name, cuisine, description, price, image_url, rating, features, timezone,
  booking_settings, social_media_links, amenities, dress_code, parking_info,
  average_meal_duration, cancellation_policy, deposit_required, auto_confirm_bookings,
  admin_id, created_at, updated_at
) VALUES
-- Fine Dining
('Bella Vista', 'Italian', 'Authentic Italian cuisine with panoramic city views', '$$$$',
 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800',
 4.8, '["fine dining", "wine list", "city view"]'::jsonb, 'UTC',
 '{"min_party_size": 2, "max_party_size": 12, "booking_window_days": 60, "min_advance_hours": 24}'::jsonb,
 '{"instagram": "@bellavista_nyc", "facebook": "BellaVistaNYC"}'::jsonb,
 ARRAY['wifi', 'parking', 'valet', 'private dining', 'wine cellar'],
 'formal', 'Valet parking available ($15)', '120 minutes'::interval,
 '{"free_until": 48, "charge_percentage": 100}'::jsonb, true, false,
 (SELECT id FROM auth.users LIMIT 1), now(), now()),

-- Casual Dining
('Taco Fiesta', 'Mexican', 'Authentic Mexican street food with modern twists', '$$',
 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800',
 4.3, '["casual", "family friendly", "takeout"]'::jsonb, 'UTC',
 '{"min_party_size": 1, "max_party_size": 25, "booking_window_days": 14, "min_advance_hours": 1}'::jsonb,
 '{"instagram": "@tacofiesta", "twitter": "@tacofiesta"}'::jsonb,
 ARRAY['wifi', 'parking', 'outdoor seating', 'kids menu'],
 'casual', 'Free parking lot', '60 minutes'::interval,
 '{"free_until": 12, "charge_percentage": 25}'::jsonb, false, true,
 (SELECT id FROM auth.users LIMIT 1 OFFSET 1), now(), now()),

-- Asian Fusion
('Sakura Fusion', 'Asian Fusion', 'Contemporary Asian cuisine blending traditional flavors with modern techniques', '$$$',
 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800',
 4.6, '["fusion", "sushi", "cocktails"]'::jsonb, 'UTC',
 '{"min_party_size": 2, "max_party_size": 18, "booking_window_days": 30, "min_advance_hours": 2}'::jsonb,
 '{"instagram": "@sakurafusion", "website": "sakurafusion.com"}'::jsonb,
 ARRAY['wifi', 'parking', 'bar', 'private dining', 'vegan options'],
 'smart_casual', 'Underground parking ($5/hour)', '90 minutes'::interval,
 '{"free_until": 24, "charge_percentage": 50}'::jsonb, false, true,
 (SELECT id FROM auth.users LIMIT 1 OFFSET 2), now(), now()),

-- Steakhouse
('Prime Cut Steakhouse', 'American', 'Premium steaks and seafood with extensive wine collection', '$$$$',
 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800',
 4.7, '["steakhouse", "wine list", "private dining"]'::jsonb, 'UTC',
 '{"min_party_size": 2, "max_party_size": 16, "booking_window_days": 45, "min_advance_hours": 12}'::jsonb,
 '{"instagram": "@primecutsteak", "facebook": "PrimeCutSteakhouse"}'::jsonb,
 ARRAY['wifi', 'valet', 'private dining', 'wine cellar', 'sommelier'],
 'business_casual', 'Valet parking ($20)', '150 minutes'::interval,
 '{"free_until": 72, "charge_percentage": 100}'::jsonb, true, false,
 (SELECT id FROM auth.users LIMIT 1 OFFSET 3), now(), now()),

-- Mediterranean
('Olive Garden Express', 'Mediterranean', 'Fresh Mediterranean cuisine with daily seafood specials', '$$',
 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800',
 4.2, '["mediterranean", "seafood", "healthy"]'::jsonb, 'UTC',
 '{"min_party_size": 1, "max_party_size": 22, "booking_window_days": 21, "min_advance_hours": 1}'::jsonb,
 '{"instagram": "@olivegardenexp", "twitter": "@olivegardenexp"}'::jsonb,
 ARRAY['wifi', 'parking', 'outdoor seating', 'gluten free', 'vegetarian'],
 'casual', 'Street parking and lot available', '75 minutes'::interval,
 '{"free_until": 18, "charge_percentage": 30}'::jsonb, false, true,
 (SELECT id FROM auth.users LIMIT 1 OFFSET 4), now(), now()),

-- French Bistro
('Le Petit Bistro', 'French', 'Classic French bistro with authentic Parisian atmosphere', '$$$',
 'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?w=800',
 4.5, '["french", "bistro", "romantic"]'::jsonb, 'UTC',
 '{"min_party_size": 2, "max_party_size": 14, "booking_window_days": 35, "min_advance_hours": 3}'::jsonb,
 '{"instagram": "@lepetitbistro", "facebook": "LePetitBistro"}'::jsonb,
 ARRAY['wifi', 'parking', 'romantic', 'private dining', 'wine list'],
 'smart_casual', 'Metered street parking', '100 minutes'::interval,
 '{"free_until": 36, "charge_percentage": 75}'::jsonb, false, true,
 (SELECT id FROM auth.users LIMIT 1 OFFSET 5), now(), now()),

-- BBQ Joint
('Smoky Joe''s BBQ', 'Barbecue', 'Award-winning smoked meats and Southern comfort food', '$',
 'https://images.unsplash.com/photo-1529042410759-befb1204b468?w=800',
 4.4, '["bbq", "smoked", "casual"]'::jsonb, 'UTC',
 '{"min_party_size": 1, "max_party_size": 30, "booking_window_days": 14, "min_advance_hours": 1}'::jsonb,
 '{"instagram": "@smokyjoesbbq", "website": "smokyjoesbbq.com"}'::jsonb,
 ARRAY['parking', 'outdoor seating', 'takeout', 'family friendly', 'beer garden'],
 'casual', 'Large gravel parking lot', '45 minutes'::interval,
 '{"free_until": 6, "charge_percentage": 15}'::jsonb, false, true,
 (SELECT id FROM auth.users LIMIT 1 OFFSET 6), now(), now()),

-- Seafood Restaurant
('Ocean Breeze Seafood', 'Seafood', 'Fresh seafood daily with ocean views and sunset dining', '$$$',
 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800',
 4.3, '["seafood", "ocean view", "sunset dining"]'::jsonb, 'UTC',
 '{"min_party_size": 2, "max_party_size": 20, "booking_window_days": 28, "min_advance_hours": 2}'::jsonb,
 '{"instagram": "@oceanbreezesfd", "facebook": "OceanBreezeSeafood"}'::jsonb,
 ARRAY['wifi', 'parking', 'ocean view', 'bar', 'live music'],
 'casual', 'Pier parking ($8/day)', '80 minutes'::interval,
 '{"free_until": 24, "charge_percentage": 40}'::jsonb, false, true,
 (SELECT id FROM auth.users LIMIT 1 OFFSET 7), now(), now()),

-- Vegan Restaurant
('Green Leaf Vegan', 'Vegan', 'Plant-based cuisine with global influences and creative presentations', '$$',
 'https://images.unsplash.com/photo-1551218808-94e220e084d2?w=800',
 4.1, '["vegan", "plant-based", "healthy"]'::jsonb, 'UTC',
 '{"min_party_size": 1, "max_party_size": 16, "booking_window_days": 21, "min_advance_hours": 1}'::jsonb,
 '{"instagram": "@greenleafvegan", "website": "greenleafvegan.com"}'::jsonb,
 ARRAY['wifi', 'parking', 'vegan', 'gluten free', 'organic', 'juice bar'],
 'casual', 'Bike racks and street parking', '55 minutes'::interval,
 '{"free_until": 12, "charge_percentage": 20}'::jsonb, false, true,
 (SELECT id FROM auth.users LIMIT 1 OFFSET 8), now(), now()),

-- Dessert Cafe
('Sweet Dreams Bakery', 'Desserts', 'Artisan pastries, cakes, and specialty coffees in a cozy atmosphere', '$',
 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=800',
 4.0, '["bakery", "coffee", "desserts"]'::jsonb, 'UTC',
 '{"min_party_size": 1, "max_party_size": 8, "booking_window_days": 7, "min_advance_hours": 0}'::jsonb,
 '{"instagram": "@sweetdreamsbakery", "facebook": "SweetDreamsBakery"}'::jsonb,
 ARRAY['wifi', 'parking', 'takeout', 'coffee', 'bakery', 'gluten free options'],
 'casual', 'Small lot parking', '30 minutes'::interval,
 '{"free_until": 2, "charge_percentage": 0}'::jsonb, false, true,
 (SELECT id FROM auth.users LIMIT 1 OFFSET 9), now(), now())
ON CONFLICT (name) DO NOTHING;

-- Add restaurant locations for the new restaurants
INSERT INTO public.restaurant_locations (
  restaurant_id, address, city, state, zip, phone, email, operating_hours,
  latitude, longitude, created_at, updated_at
)
SELECT
  r.id,
  CASE r.name
    WHEN 'Bella Vista' THEN '123 Broadway Ave, New York, NY 10001'
    WHEN 'Taco Fiesta' THEN '456 Main St, Los Angeles, CA 90210'
    WHEN 'Sakura Fusion' THEN '789 Pine St, Seattle, WA 98101'
    WHEN 'Prime Cut Steakhouse' THEN '321 Oak Ave, Chicago, IL 60601'
    WHEN 'Olive Garden Express' THEN '654 Elm St, Miami, FL 33101'
    WHEN 'Le Petit Bistro' THEN '987 Maple Dr, Boston, MA 02101'
    WHEN 'Smoky Joe''s BBQ' THEN '147 Texas St, Austin, TX 78701'
    WHEN 'Ocean Breeze Seafood' THEN '258 Harbor View, San Diego, CA 92101'
    WHEN 'Green Leaf Vegan' THEN '369 Garden Ln, Portland, OR 97201'
    WHEN 'Sweet Dreams Bakery' THEN '741 Baker St, Denver, CO 80201'
  END,
  CASE r.name
    WHEN 'Bella Vista' THEN 'New York'
    WHEN 'Taco Fiesta' THEN 'Los Angeles'
    WHEN 'Sakura Fusion' THEN 'Seattle'
    WHEN 'Prime Cut Steakhouse' THEN 'Chicago'
    WHEN 'Olive Garden Express' THEN 'Miami'
    WHEN 'Le Petit Bistro' THEN 'Boston'
    WHEN 'Smoky Joe''s BBQ' THEN 'Austin'
    WHEN 'Ocean Breeze Seafood' THEN 'San Diego'
    WHEN 'Green Leaf Vegan' THEN 'Portland'
    WHEN 'Sweet Dreams Bakery' THEN 'Denver'
  END,
  CASE r.name
    WHEN 'Bella Vista' THEN 'NY'
    WHEN 'Taco Fiesta' THEN 'CA'
    WHEN 'Sakura Fusion' THEN 'WA'
    WHEN 'Prime Cut Steakhouse' THEN 'IL'
    WHEN 'Olive Garden Express' THEN 'FL'
    WHEN 'Le Petit Bistro' THEN 'MA'
    WHEN 'Smoky Joe''s BBQ' THEN 'TX'
    WHEN 'Ocean Breeze Seafood' THEN 'CA'
    WHEN 'Green Leaf Vegan' THEN 'OR'
    WHEN 'Sweet Dreams Bakery' THEN 'CO'
  END,
  CASE r.name
    WHEN 'Bella Vista' THEN '10001'
    WHEN 'Taco Fiesta' THEN '90210'
    WHEN 'Sakura Fusion' THEN '98101'
    WHEN 'Prime Cut Steakhouse' THEN '60601'
    WHEN 'Olive Garden Express' THEN '33101'
    WHEN 'Le Petit Bistro' THEN '02101'
    WHEN 'Smoky Joe''s BBQ' THEN '78701'
    WHEN 'Ocean Breeze Seafood' THEN '92101'
    WHEN 'Green Leaf Vegan' THEN '97201'
    WHEN 'Sweet Dreams Bakery' THEN '80201'
  END,
  CASE r.name
    WHEN 'Bella Vista' THEN '+1-212-555-0123'
    WHEN 'Taco Fiesta' THEN '+1-323-555-0456'
    WHEN 'Sakura Fusion' THEN '+1-206-555-0789'
    WHEN 'Prime Cut Steakhouse' THEN '+1-312-555-0321'
    WHEN 'Olive Garden Express' THEN '+1-305-555-0654'
    WHEN 'Le Petit Bistro' THEN '+1-617-555-0987'
    WHEN 'Smoky Joe''s BBQ' THEN '+1-512-555-0147'
    WHEN 'Ocean Breeze Seafood' THEN '+1-619-555-0258'
    WHEN 'Green Leaf Vegan' THEN '+1-503-555-0369'
    WHEN 'Sweet Dreams Bakery' THEN '+1-303-555-0741'
  END,
  CASE r.name
    WHEN 'Bella Vista' THEN 'info@bellavista-nyc.com'
    WHEN 'Taco Fiesta' THEN 'hello@tacofiesta.com'
    WHEN 'Sakura Fusion' THEN 'reservations@sakurafusion.com'
    WHEN 'Prime Cut Steakhouse' THEN 'info@primecutsteak.com'
    WHEN 'Olive Garden Express' THEN 'contact@olivegardenexp.com'
    WHEN 'Le Petit Bistro' THEN 'bonjour@lepetitbistro.com'
    WHEN 'Smoky Joe''s BBQ' THEN 'info@smokyjoesbbq.com'
    WHEN 'Ocean Breeze Seafood' THEN 'reservations@oceanbreezesfd.com'
    WHEN 'Green Leaf Vegan' THEN 'hello@greenleafvegan.com'
    WHEN 'Sweet Dreams Bakery' THEN 'orders@sweetdreamsbakery.com'
  END,
  '{
    "monday": {"open": "11:00", "close": "22:00"},
    "tuesday": {"open": "11:00", "close": "22:00"},
    "wednesday": {"open": "11:00", "close": "22:00"},
    "thursday": {"open": "11:00", "close": "23:00"},
    "friday": {"open": "11:00", "close": "23:00"},
    "saturday": {"open": "12:00", "close": "23:00"},
    "sunday": {"open": "12:00", "close": "21:00"}
  }'::jsonb,
  CASE r.name
    WHEN 'Bella Vista' THEN 40.7505
    WHEN 'Taco Fiesta' THEN 34.0522
    WHEN 'Sakura Fusion' THEN 47.6062
    WHEN 'Prime Cut Steakhouse' THEN 41.8781
    WHEN 'Olive Garden Express' THEN 25.7617
    WHEN 'Le Petit Bistro' THEN 42.3601
    WHEN 'Smoky Joe''s BBQ' THEN 30.2672
    WHEN 'Ocean Breeze Seafood' THEN 32.7157
    WHEN 'Green Leaf Vegan' THEN 45.5152
    WHEN 'Sweet Dreams Bakery' THEN 39.7392
  END,
  CASE r.name
    WHEN 'Bella Vista' THEN -73.9934
    WHEN 'Taco Fiesta' THEN -118.2437
    WHEN 'Sakura Fusion' THEN -122.3321
    WHEN 'Prime Cut Steakhouse' THEN -87.6298
    WHEN 'Olive Garden Express' THEN -80.1918
    WHEN 'Le Petit Bistro' THEN -71.0589
    WHEN 'Smoky Joe''s BBQ' THEN -97.7431
    WHEN 'Ocean Breeze Seafood' THEN -117.1611
    WHEN 'Green Leaf Vegan' THEN -122.6784
    WHEN 'Sweet Dreams Bakery' THEN -104.9903
  END,
  now(), now()
FROM public.restaurants r
WHERE r.name IN (
  'Bella Vista', 'Taco Fiesta', 'Sakura Fusion', 'Prime Cut Steakhouse',
  'Olive Garden Express', 'Le Petit Bistro', 'Smoky Joe''s BBQ',
  'Ocean Breeze Seafood', 'Green Leaf Vegan', 'Sweet Dreams Bakery'
)
ON CONFLICT (restaurant_id, address) DO NOTHING;

-- Add sample tables for the new restaurants
INSERT INTO public.tables (restaurant_id, table_number, capacity, is_available, section, created_at, updated_at)
SELECT
  rl.restaurant_id,
  t.table_number,
  t.capacity,
  true,
  t.section,
  now(),
  now()
FROM public.restaurant_locations rl
CROSS JOIN (
  VALUES
    ('T1', 2, 'window'),
    ('T2', 2, 'window'),
    ('T3', 4, 'main'),
    ('T4', 4, 'main'),
    ('T5', 6, 'private'),
    ('T6', 8, 'private'),
    ('B1', 2, 'bar'),
    ('B2', 2, 'bar'),
    ('P1', 10, 'patio'),
    ('P2', 12, 'patio')
) AS t(table_number, capacity, section)
WHERE rl.restaurant_id IN (
  SELECT id FROM public.restaurants
  WHERE name IN (
    'Bella Vista', 'Taco Fiesta', 'Sakura Fusion', 'Prime Cut Steakhouse',
    'Olive Garden Express', 'Le Petit Bistro', 'Smoky Joe''s BBQ',
    'Ocean Breeze Seafood', 'Green Leaf Vegan', 'Sweet Dreams Bakery'
  )
)
ON CONFLICT (restaurant_id, table_number) DO NOTHING;

-- Create payment settings for all restaurants
INSERT INTO public.payment_settings (restaurant_id, is_enabled, currency, supported_providers, auto_capture)
SELECT
  r.id,
  true,
  'usd',
  CASE
    WHEN r.price = '$$$$' THEN ARRAY['stripe', 'paypal']
    ELSE ARRAY['stripe']
  END,
  CASE
    WHEN r.price = '$$$$' THEN false -- Manual capture for high-end
    ELSE true -- Auto capture for others
  END
FROM public.restaurants r
ON CONFLICT (restaurant_id) DO NOTHING;

-- Create loyalty programs for some restaurants
INSERT INTO public.loyalty_programs (
  restaurant_id, name, description, points_per_visit, points_per_spend,
  reward_tiers, is_active, created_at, updated_at
)
SELECT
  r.id,
  r.name || ' Rewards',
  'Earn points with every visit to ' || r.name,
  10,
  0.01,
  '{
    "bronze": {"points_required": 100, "benefits": ["Birthday reward", "Loyalty discount"]},
    "silver": {"points_required": 250, "benefits": ["Priority seating", "Exclusive offers"]},
    "gold": {"points_required": 500, "benefits": ["Free appetizer", "VIP treatment", "Personal concierge"]}
  }'::jsonb,
  true,
  now(),
  now()
FROM public.restaurants r
WHERE r.price IN ('$$$', '$$$$')
ON CONFLICT (restaurant_id) DO NOTHING;

-- Create restaurant settings for enhanced booking functionality
INSERT INTO public.restaurant_settings (
  restaurant_id, booking_window_days, min_advance_booking_hours, max_party_size,
  default_seating_duration, auto_confirm_limit, require_deposit, deposit_amount,
  cancellation_policy, created_at, updated_at
)
SELECT
  r.id,
  CASE
    WHEN r.price = '$$$$' THEN 60
    WHEN r.price = '$$$' THEN 30
    ELSE 14
  END,
  CASE
    WHEN r.price = '$$$$' THEN 24
    ELSE 1
  END,
  CASE
    WHEN r.price = '$$$$' THEN 16
    WHEN r.price = '$$$' THEN 12
    ELSE 20
  END,
  90,
  CASE
    WHEN r.price = '$' THEN 8
    ELSE 4
  END,
  CASE
    WHEN r.price = '$$$$' THEN true
    ELSE false
  END,
  CASE
    WHEN r.price = '$$$$' THEN 50.00
    ELSE null
  END,
  CASE
    WHEN r.price = '$$$$' THEN '{"free_until": 48, "charge_percentage": 100}'::jsonb
    WHEN r.price = '$$$' THEN '{"free_until": 24, "charge_percentage": 50}'::jsonb
    ELSE '{"free_until": 12, "charge_percentage": 25}'::jsonb
  END,
  now(),
  now()
FROM public.restaurants r
ON CONFLICT (restaurant_id) DO NOTHING;

-- Create some sample reviews for the new restaurants
INSERT INTO public.reviews (
  restaurant_id, customer_id, rating, title, content, created_at, updated_at,
  helpful_count, is_verified
)
SELECT
  r.id,
  (SELECT id FROM auth.users LIMIT 1),
  CASE (random() * 4 + 1)::int
    WHEN 1 THEN 3.5
    WHEN 2 THEN 4.0
    WHEN 3 THEN 4.5
    WHEN 4 THEN 5.0
  END,
  CASE r.name
    WHEN 'Bella Vista' THEN 'Exceptional Italian dining experience'
    WHEN 'Taco Fiesta' THEN 'Authentic Mexican flavors with a modern twist'
    WHEN 'Sakura Fusion' THEN 'Innovative Asian fusion at its best'
    WHEN 'Prime Cut Steakhouse' THEN 'Perfect steak every time'
    WHEN 'Olive Garden Express' THEN 'Fresh and flavorful Mediterranean'
    WHEN 'Le Petit Bistro' THEN 'Authentic French bistro atmosphere'
    WHEN 'Smoky Joe''s BBQ' THEN 'Best smoked meats in town'
    WHEN 'Ocean Breeze Seafood' THEN 'Fresh seafood with amazing views'
    WHEN 'Green Leaf Vegan' THEN 'Delicious plant-based options'
    WHEN 'Sweet Dreams Bakery' THEN 'Heavenly pastries and desserts'
  END,
  CASE r.name
    WHEN 'Bella Vista' THEN 'The pasta was perfectly al dente and the wine selection was outstanding. The city views from our table were spectacular.'
    WHEN 'Taco Fiesta' THEN 'Great tacos with fresh ingredients. The salsa bar was amazing and the margaritas were perfectly balanced.'
    WHEN 'Sakura Fusion' THEN 'Creative fusion dishes that work surprisingly well together. Service was attentive and knowledgeable.'
    WHEN 'Prime Cut Steakhouse' THEN 'The steaks were cooked to perfection and the sides were excellent. Worth every penny.'
    WHEN 'Olive Garden Express' THEN 'Fresh seafood and vibrant flavors. The hummus was homemade and delicious.'
    WHEN 'Le Petit Bistro' THEN 'Authentic French cuisine in a charming bistro setting. The escargot was perfectly prepared.'
    WHEN 'Smoky Joe''s BBQ' THEN 'The brisket was tender and smoky, ribs were fall-off-the-bone. Best BBQ I''ve had.'
    WHEN 'Ocean Breeze Seafood' THEN 'Fresh catch of the day was excellent. The sunset views made it even more special.'
    WHEN 'Green Leaf Vegan' THEN 'Amazing plant-based dishes that don''t compromise on flavor. Highly recommend the jackfruit tacos.'
    WHEN 'Sweet Dreams Bakery' THEN 'The croissants were flaky and buttery, best I''ve had outside of Paris.'
  END,
  now() - (random() * interval '30 days'),
  now(),
  (random() * 10)::int,
  true
FROM public.restaurants r
WHERE r.name IN (
  'Bella Vista', 'Taco Fiesta', 'Sakura Fusion', 'Prime Cut Steakhouse',
  'Olive Garden Express', 'Le Petit Bistro', 'Smoky Joe''s BBQ',
  'Ocean Breeze Seafood', 'Green Leaf Vegan', 'Sweet Dreams Bakery'
)
ON CONFLICT DO NOTHING;

-- Update restaurant ratings based on reviews
UPDATE public.restaurants
SET rating = (
  SELECT AVG(rating) FROM public.reviews WHERE restaurant_id = restaurants.id
)
WHERE id IN (
  SELECT restaurant_id FROM public.reviews GROUP BY restaurant_id
);
