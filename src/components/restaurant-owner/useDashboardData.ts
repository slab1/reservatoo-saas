
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface User {
  id: string;
  email: string;
  role?: string;
}

interface Restaurant {
  id: string;
  name: string;
  locations?: Array<{
    id: string;
    restaurant_id: string;
    address: string;
    city: string;
    state: string;
    zip: string;
    phone: string;
  }>;
}

interface Reservation {
  id: string;
  status: string;
  restaurant_location_id: string;
}

export function useDashboardData(user: User | null) {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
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
      
      const { data: restaurantData, error: restaurantError } = await supabase
        .from("restaurants")
        .select(`
          id,
          name,
          locations:restaurant_locations(
            id,
            restaurant_id,
            address,
            city,
            state,
            zip,
            phone
          )
        `)
        .eq("admin_id", user.id);
      
      if (restaurantError) {
        throw restaurantError;
      }
      
      setRestaurants((restaurantData as any) || []);
      
      // Calculate locations and reservations
      let locationCount = 0;
      let allReservations: Reservation[] = [];
      let pendingCount = 0;
      
      for (const restaurant of restaurantData || []) {
        const locations = Array.isArray(restaurant.locations) ? restaurant.locations : [];
        locationCount += locations.length;
        
        for (const location of locations) {
          try {
            const { data: locationReservations, error: reservationError } = await supabase
              .from("reservations")
              .select("id, status, restaurant_location_id")
              .eq("restaurant_location_id", location.id);
              
            if (reservationError) {
              console.error("Error fetching reservations:", reservationError);
              continue;
            }
            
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
