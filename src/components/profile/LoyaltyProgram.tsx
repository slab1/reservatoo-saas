
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { loyaltyApi } from "@/api/loyalty";
import { useAuth } from "@/hooks/use-auth";
import { Award, Gift, Calendar, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Progress,
} from "@/components/ui/progress";
import { toast } from "sonner";
import { format } from "date-fns";

export function LoyaltyProgram() {
  const { user } = useAuth();
  
  const {
    data: loyaltyData,
    isLoading: isLoadingLoyalty,
    refetch: refetchLoyalty
  } = useQuery({
    queryKey: ["loyalty", user?.id],
    queryFn: () => loyaltyApi.getUserPoints(user?.id || ""),
    enabled: !!user
  });
  
  const {
    data: rewards,
    isLoading: isLoadingRewards
  } = useQuery({
    queryKey: ["loyalty-rewards"],
    queryFn: () => loyaltyApi.getAvailableRewards()
  });
  
  const {
    data: redemptionHistory,
    isLoading: isLoadingHistory,
    refetch: refetchHistory
  } = useQuery({
    queryKey: ["loyalty-history", user?.id],
    queryFn: () => loyaltyApi.getUserRedemptionHistory(user?.id || ""),
    enabled: !!user
  });
  
 const handleRedeemReward = async (rewardId: string) => {
  if (!user) return;

  try {
    const result = await loyaltyApi.redeemReward(user.id, rewardId);

    if (result.success) {
      toast.success("Reward redeemed successfully!");
      refetchLoyalty();
      refetchHistory();
    }
  } catch (error) {
    if (error instanceof Error) {
      toast.error(error.message);
    } else {
      toast.error("Failed to redeem reward");
    }
  }
};

  
  const isLoading = isLoadingLoyalty || isLoadingRewards || isLoadingHistory;
  const points = loyaltyData?.points || 0;
  
  // Determine next tier and progress
  let nextTier = "";
  let nextTierPoints = 0;
  let progress = 0;
  
  if (points < 200) {
    nextTier = "Silver";
    nextTierPoints = 200;
    progress = (points / 200) * 100;
  } else if (points < 500) {
    nextTier = "Gold";
    nextTierPoints = 500;
    progress = ((points - 200) / 300) * 100;
  } else if (points < 1000) {
    nextTier = "Platinum";
    nextTierPoints = 1000;
    progress = ((points - 500) / 500) * 100;
  } else {
    nextTier = "Platinum";
    nextTierPoints = points;
    progress = 100;
  }
  
  if (!user) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Loyalty Program</CardTitle>
          <CardDescription>
            Sign in to view and manage your loyalty points
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Award className="h-5 w-5 mr-2 text-primary" />
            Dining Rewards
          </CardTitle>
          <CardDescription>
            Earn points for every reservation and redeem them for exclusive rewards
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingLoyalty ? (
            <div>Loading your rewards information...</div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-bold">{points} points</h3>
                  <p className="text-sm text-muted-foreground">
                    Current tier: {loyaltyData?.tier || "Bronze"}
                  </p>
                </div>
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <Award className="h-8 w-8 text-primary" />
                </div>
              </div>
              
              {loyaltyData?.tier !== "Platinum" && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress to {nextTier}</span>
                    <span>{points} / {nextTierPoints} points</span>
                  </div>
                  <Progress value={progress} />
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="bg-muted rounded-lg p-4 text-center">
                  <p className="text-sm text-muted-foreground">Earn points</p>
                  <div className="mt-1 font-semibold">10 pts per reservation</div>
                </div>
                <div className="bg-muted rounded-lg p-4 text-center">
                  <p className="text-sm text-muted-foreground">Bonus points</p>
                  <div className="mt-1 font-semibold">50 pts for reviews</div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Gift className="h-5 w-5 mr-2 text-primary" />
            Available Rewards
          </CardTitle>
          <CardDescription>
            Redeem your points for these exclusive rewards
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingRewards ? (
            <div>Loading available rewards...</div>
          ) : rewards && rewards.length > 0 ? (
            <div className="grid gap-4">
              {rewards.map((reward) => (
                <div key={reward.id} className="flex items-center justify-between border rounded-lg p-4">
                  <div className="flex-1">
                    <h4 className="font-medium">{reward.name}</h4>
                    <p className="text-sm text-muted-foreground">{reward.description}</p>
                  </div>
                  <div className="flex items-center">
                    <div className="text-right mr-4">
                      <div className="font-semibold">{reward.points_required} pts</div>
                      <span className={`text-xs ${points >= reward.points_required ? 'text-green-600' : 'text-muted-foreground'}`}>
                        {points >= reward.points_required ? "Available" : "Keep earning"}
                      </span>
                    </div>
                    <Button 
                      size="sm" 
                      disabled={points < reward.points_required}
                      onClick={() => handleRedeemReward(reward.id)}
                    >
                      Redeem
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <p className="text-muted-foreground">No rewards available at this time</p>
            </div>
          )}
        </CardContent>
      </Card>
      
      {redemptionHistory && redemptionHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="h-5 w-5 mr-2 text-primary" />
              Redemption History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {redemptionHistory.map((redemption) => (
                <div key={redemption.id} className="flex items-start border-b pb-4 last:border-0">
                  <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center mr-3">
                    <Check className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between">
                      <h4 className="font-medium">{redemption.reward?.name}</h4>
                      <span className="text-sm font-medium">
                        -{redemption.points_used} pts
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {format(new Date(redemption.created_at), "MMMM d, yyyy 'at' h:mm a")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
