
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type User = {
  id: string;
  email: string;
  role?: string;
};

export function useDashboardData(user: User | null) {
  const [restaurants, setRestaurants] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [totalReservations, setTotalReservations] = useState(0);
  const [pendingReservations, setPendingReservations] = useState(0);
  const [totalLocations, setTotalLocations] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    try {
      if (!user) return;
      
      setIsLoading(true);
      
      // Temporary mock implementation since getByManager doesn't exist
      // In a real implementation, you would fetch the manager's restaurants
      const { data: restaurantData, error } = await supabase
        .from("restaurants")
        .select("*, locations:restaurant_locations(*)")
        .eq("adminId", user.id);
      
      if (error) {
        throw error;
      }
      
      setRestaurants(restaurantData || []);
      
      // Calculate locations
      let locationCount = 0;
      let allReservations = [];
      let pendingCount = 0;
      
      for (const restaurant of restaurantData || []) {
        const locations = restaurant.locations || [];
        locationCount += locations.length;
        
        for (const location of locations) {
          try {
            const { data: locationReservations } = await supabase
              .from("reservations")
              .select("*")
              .eq("restaurant_location_id", location.id);
              
            if (locationReservations) {
              allReservations = [...allReservations, ...locationReservations];
              pendingCount += locationReservations.filter(r => r.status === 'pending').length;
            }
          } catch (locError) {
            console.error("Error fetching location reservations:", locError);
          }
        }
      }
      
      setTotalLocations(locationCount);
      setReservations(allReservations);
      setTotalReservations(allReservations.length);
      setPendingReservations(pendingCount);
      
    } catch (error) {
      console.error("Error loading dashboard data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    restaurants,
    reservations,
    totalReservations,
    pendingReservations,
    totalLocations,
    isLoading,
    loadDashboardData
  };
}
