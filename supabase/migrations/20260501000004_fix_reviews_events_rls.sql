-- Migration: Fix RLS policies for reviews and special_events
-- Date: 2026-05-01
-- Purpose: Allow users to insert/update/delete their own reviews and special events

-- ============================================
-- REVIEWS: User-level CRUD policies
-- ============================================

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can insert reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users can update own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users can delete own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Admins can manage reviews" ON public.reviews;

-- Allow users to insert their own reviews
CREATE POLICY "Users can insert reviews" ON public.reviews
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own reviews
CREATE POLICY "Users can update own reviews" ON public.reviews
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their own reviews
CREATE POLICY "Users can delete own reviews" ON public.reviews
  FOR DELETE
  USING (auth.uid() = user_id);

-- Admins can manage all reviews
CREATE POLICY "Admins can manage reviews" ON public.reviews
  FOR ALL
  USING (is_admin())
  WITH CHECK (is_admin());

-- ============================================
-- SPECIAL_EVENTS: Fix contradictory CHECK policy
-- ============================================

DROP POLICY IF EXISTS "Users can create special event requests" ON public.special_events;
DROP POLICY IF EXISTS "Users can update their own special event requests" ON public.special_events;

-- Allow users to create their own event requests
CREATE POLICY "Users can create special event requests" ON public.special_events
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own event requests
CREATE POLICY "Users can update their own special event requests" ON public.special_events
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
