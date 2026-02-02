import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Restaurant, RestaurantLocationAddress } from "@/api/types";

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
      return (data || []).map((r) => {
        const locations = (r as any).locations?.map((loc: any) => ({
          ...loc,
          address: loc.address as string | RestaurantLocationAddress
        }));

        return {
          ...r,
          locations
        };
      }) as Restaurant[];
    },
    enabled: !!userId,
  });
}
