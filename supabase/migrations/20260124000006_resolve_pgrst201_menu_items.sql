-- Aggressive cleanup of duplicate foreign keys for menu_items
DO $$ 
BEGIN
    -- Drop all known possible FK names for menu_items -> menu_categories
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'menu_items_category_id_fkey') THEN
        ALTER TABLE public.menu_items DROP CONSTRAINT menu_items_category_id_fkey;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_menu_items_category_id_ref_menu_categories') THEN
        ALTER TABLE public.menu_items DROP CONSTRAINT fk_menu_items_category_id_ref_menu_categories;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_menu_items_category') THEN
        ALTER TABLE public.menu_items DROP CONSTRAINT fk_menu_items_category;
    END IF;

    -- Create a single, clean foreign key
    ALTER TABLE public.menu_items 
    ADD CONSTRAINT fk_menu_items_category 
    FOREIGN KEY (category_id) 
    REFERENCES public.menu_categories(id) 
    ON DELETE SET NULL;

    -- Also check restaurant_id ambiguity
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'menu_items_restaurant_id_fkey') THEN
        ALTER TABLE public.menu_items DROP CONSTRAINT menu_items_restaurant_id_fkey;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_menu_items_restaurant') THEN
        ALTER TABLE public.menu_items DROP CONSTRAINT fk_menu_items_restaurant;
    END IF;

    -- Create a single, clean foreign key
    ALTER TABLE public.menu_items 
    ADD CONSTRAINT fk_menu_items_restaurant 
    FOREIGN KEY (restaurant_id) 
    REFERENCES public.restaurants(id) 
    ON DELETE CASCADE;

END $$;
