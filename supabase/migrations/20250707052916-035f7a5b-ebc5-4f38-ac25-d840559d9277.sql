-- Fix critical schema issues

-- 1. Fix menu_items.restaurant_id to be UUID instead of TEXT
ALTER TABLE public.menu_items 
ALTER COLUMN restaurant_id TYPE uuid USING restaurant_id::uuid;

-- 2. Add missing foreign key constraints
ALTER TABLE public.menu_items 
ADD CONSTRAINT fk_menu_items_restaurant 
FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;

ALTER TABLE public.menu_items 
ADD CONSTRAINT fk_menu_items_category 
FOREIGN KEY (category_id) REFERENCES public.menu_categories(id) ON DELETE SET NULL;

-- 3. Add foreign keys for reservations
ALTER TABLE public.reservations 
ADD CONSTRAINT fk_reservations_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE public.reservations 
ADD CONSTRAINT fk_reservations_location 
FOREIGN KEY (restaurant_location_id) REFERENCES public.restaurant_locations(id) ON DELETE SET NULL;

ALTER TABLE public.reservations 
ADD CONSTRAINT fk_reservations_table 
FOREIGN KEY (table_id) REFERENCES public.tables(id) ON DELETE SET NULL;

-- 4. Add missing foreign keys for restaurant relationships
ALTER TABLE public.restaurant_locations 
ADD CONSTRAINT fk_restaurant_locations_restaurant 
FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;

ALTER TABLE public.tables 
ADD CONSTRAINT fk_tables_location 
FOREIGN KEY (restaurant_location_id) REFERENCES public.restaurant_locations(id) ON DELETE CASCADE;

-- 5. Add foreign keys for reviews and ratings
ALTER TABLE public.restaurant_reviews 
ADD CONSTRAINT fk_reviews_restaurant 
FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;

ALTER TABLE public.restaurant_reviews 
ADD CONSTRAINT fk_reviews_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 6. Add foreign keys for loyalty system
ALTER TABLE public.loyalty_redemptions 
ADD CONSTRAINT fk_redemptions_reward 
FOREIGN KEY (reward_id) REFERENCES public.loyalty_rewards(id) ON DELETE CASCADE;

-- 7. Add foreign keys for partnership system
ALTER TABLE public.partner_restaurants 
ADD CONSTRAINT fk_partner_restaurants_partner 
FOREIGN KEY (partner_id) REFERENCES public.restaurant_partners(id) ON DELETE CASCADE;

ALTER TABLE public.partner_restaurants 
ADD CONSTRAINT fk_partner_restaurants_restaurant 
FOREIGN KEY (restaurant_id) REFERENCES public.restaurants(id) ON DELETE CASCADE;

ALTER TABLE public.restaurant_partners 
ADD CONSTRAINT fk_partners_subscription_plan 
FOREIGN KEY (subscription_plan_id) REFERENCES public.subscription_plans(id) ON DELETE SET NULL;

-- 8. Add composite unique constraints to prevent duplicates
ALTER TABLE public.user_favorites 
ADD CONSTRAINT unique_user_restaurant_favorite 
UNIQUE (user_id, restaurant_id);

ALTER TABLE public.user_roles 
ADD CONSTRAINT unique_user_role 
UNIQUE (user_id, role);

-- 9. Create missing indexes for performance
CREATE INDEX IF NOT EXISTS idx_reservations_date_time ON public.reservations(reservation_date, reservation_time);
CREATE INDEX IF NOT EXISTS idx_reservations_status ON public.reservations(status);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON public.menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON public.menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_restaurant_reviews_restaurant ON public.restaurant_reviews(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_restaurant_reviews_rating ON public.restaurant_reviews(rating);
CREATE INDEX IF NOT EXISTS idx_loyalty_points_user ON public.loyalty_points(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_user ON public.user_roles(user_id);

-- 10. Add check constraints for data integrity
ALTER TABLE public.restaurant_reviews 
ADD CONSTRAINT check_rating_range 
CHECK (rating >= 1 AND rating <= 5);

ALTER TABLE public.reservations 
ADD CONSTRAINT check_party_size 
CHECK (party_size > 0 AND party_size <= 20);

ALTER TABLE public.tables 
ADD CONSTRAINT check_table_capacity 
CHECK (capacity > 0 AND capacity <= 50);