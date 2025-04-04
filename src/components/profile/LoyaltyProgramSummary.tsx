
import { Award, Gift } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export function LoyaltyProgramSummary() {
  const { user } = useAuth();
  
  // Mock loyalty data for display - would connect to real API in production
  const loyaltyPoints = 320;
  const tierProgress = 60; // percentage to next tier
  
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center text-lg">
          <Award className="h-5 w-5 mr-2 text-primary" />
          Your Rewards Status
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold">{loyaltyPoints} points</p>
              <p className="text-sm text-muted-foreground">
                Current tier: {loyaltyPoints < 200 ? "Bronze" : loyaltyPoints < 500 ? "Silver" : "Gold"}
              </p>
            </div>
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
              <Award className="h-7 w-7 text-primary" />
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress to next tier</span>
              <span>60%</span>
            </div>
            <Progress value={tierProgress} />
          </div>
          
          <Button variant="outline" size="sm" className="w-full mt-2">
            <Gift className="mr-2 h-4 w-4" />
            View All Rewards
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
