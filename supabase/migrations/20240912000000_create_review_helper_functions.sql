
-- Create function to increment the helpful_count of a review
CREATE OR REPLACE FUNCTION public.increment_helpful_count(review_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.restaurant_reviews
  SET helpful_count = helpful_count + 1
  WHERE id = review_id;
END;
$$;

-- Create function to decrement the helpful_count of a review
CREATE OR REPLACE FUNCTION public.decrement_helpful_count(review_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.restaurant_reviews
  SET helpful_count = GREATEST(helpful_count - 1, 0)
  WHERE id = review_id;
END;
$$;
