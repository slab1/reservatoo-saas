
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useNavigate } from "react-router-dom";
import { MarketingDashboard } from "@/components/marketing/MarketingDashboard";
import restaurantApi from "@/api/restaurant";
import { toast } from "sonner";

export default function MarketingHub() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserRestaurant = async () => {
      if (!user) return;
      
      try {
        const restaurants = await restaurantApi.getAll();
        const userRestaurant = restaurants.find(r => r.admin_id === user.id);
        
        if (userRestaurant) {
          setRestaurantId(userRestaurant.id);
        } else {
          toast.error("No restaurant found. Please register your restaurant first.");
          navigate("/restaurant-registration");
        }
      } catch (error) {
        console.error("Error fetching restaurant:", error);
        toast.error("Failed to load restaurant data");
      } finally {
        setLoading(false);
      }
    };

    if (!isLoading && user) {
      fetchUserRestaurant();
    } else if (!isLoading && !user) {
      navigate("/login");
    }
  }, [user, isLoading, navigate]);

  if (isLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading marketing hub...</p>
        </div>
      </div>
    );
  }

  if (!restaurantId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">No Restaurant Found</h2>
          <p className="text-muted-foreground mb-4">
            You need to register a restaurant before accessing the marketing hub.
          </p>
          <button
            onClick={() => navigate("/restaurant-registration")}
            className="bg-primary text-primary-foreground px-4 py-2 rounded"
          >
            Register Restaurant
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <MarketingDashboard restaurantId={restaurantId} />
    </div>
  );
}
