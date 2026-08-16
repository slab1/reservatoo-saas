-- Migration: Fix restaurant rating triggers
-- Date: 2026-05-01
-- Purpose: Replace food_rating with rating (reviews table only has rating)

-- Fix calculate_restaurant_rating_safe
CREATE OR REPLACE FUNCTION public.calculate_restaurant_rating_safe()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.restaurants
    SET rating = (
        SELECT COALESCE(AVG(rating), 0)::numeric(3,2)
        FROM public.reviews
        WHERE restaurant_id = NEW.restaurant_id
    )
    WHERE id = NEW.restaurant_id;
    RETURN NEW;
END;
$$;

-- Fix calculate_restaurant_rating (drop old one)
CREATE OR REPLACE FUNCTION public.calculate_restaurant_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.restaurants
    SET rating = (
        SELECT COALESCE(AVG(rating), 0)::numeric(3,2)
        FROM public.reviews
        WHERE restaurant_id = NEW.restaurant_id
    )
    WHERE id = NEW.restaurant_id;
    RETURN NEW;
END;
$$;
