import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Restaurant } from "@/api/types";

export function useOwnerRestaurants(userId: string | undefined) {
  return useQuery({
    queryKey: ["owner-restaurants", userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from('restaurants')
        .select('*, locations:restaurant_locations(*)')
        .eq('admin_id', userId);
      
      if (error) throw error;
      
      // Transform data to match Restaurant type
      return (data || []).map((r: any) => ({
        ...r,
        locations: r.locations?.map((loc: any) => ({
          ...loc,
          address: loc.address as string | { street?: string; city?: string; state?: string; zip?: string; country?: string }
        }))
      })) as Restaurant[];
    },
    enabled: !!userId,
  });
}
