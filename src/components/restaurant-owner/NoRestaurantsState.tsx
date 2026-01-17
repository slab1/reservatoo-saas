
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Utensils, Plus } from "lucide-react";
import { SubscriptionStatusCard } from '@/components/partnership/SubscriptionStatusCard';
import { useNavigate } from "react-router-dom";

interface NoRestaurantsStateProps {
  subscription: any;
  onUpgrade: () => void;
  onManage: () => void;
}

export const NoRestaurantsState = ({ 
  subscription, 
  onUpgrade, 
  onManage 
}: NoRestaurantsStateProps) => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Restaurant Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your restaurant operations and settings
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <SubscriptionStatusCard
          subscription={subscription}
          onUpgrade={onUpgrade}
          onManage={onManage}
        />
        
        <Card>
          <CardHeader className="text-center">
            <Utensils className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <CardTitle>No Restaurants Found</CardTitle>
            <CardDescription>
              Create your first restaurant to get started with the owner dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button size="lg" onClick={() => navigate("/restaurant-registration")}>
              <Plus className="mr-2 h-4 w-4" />
              Create Restaurant
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
