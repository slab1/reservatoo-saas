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
        .eq('admin_id', userId) as { data: any[] | null; error: any };
      
      if (error) throw error;
      
      // Transform data to match Restaurant type
      return (data || []).map((r: any) => {
        const locations = r.locations?.map((loc: any) => ({
          ...loc,
          address: loc.address as string | RestaurantLocationAddress
        }));

        return {
          ...r,
          admin_id: r.admin_id || userId, // Ensure admin_id is present
          locations
        };
      }) as Restaurant[];
    },
    enabled: !!userId,
  });
}
