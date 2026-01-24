-- Destructive migration to remove the duplicate foreign key constraint
-- Resolves PGRST201 error: "Could not embed because more than one relationship was found for 'menu_categories' and 'menu_items'"

DO $$ 
BEGIN
    -- Drop the redundant foreign key constraint
    -- We keep 'menu_items_category_id_fkey' and remove the other one
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_menu_items_category_id_ref_menu_categories') THEN
        ALTER TABLE public.menu_items DROP CONSTRAINT fk_menu_items_category_id_ref_menu_categories;
    END IF;

    -- Also check for any other known duplicates for this relationship
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_menu_items_category') THEN
        -- If we have our own custom one, we might want to keep that instead, 
        -- but the user asked to "drop one", so let's be minimal.
        -- Actually, the error mentioned the two above.
        NULL;
    END IF;
END $$;
