import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Sparkles, Award, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loyaltyApi } from "@/api/loyalty";
import { toast } from "sonner";

// Define the type for rewards
interface Reward {
  id: string;
  name: string;
  description: string;
  points_required: number;
}

export function LoyaltyCard() {
  const { user } = useAuth();
  const [points, setPoints] = useState<number>(0);
  const [tier, setTier] = useState<string>("Bronze");
  const [loading, setLoading] = useState<boolean>(true);
  const [rewards, setRewards] = useState<Reward[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchLoyaltyData = async () => {
      try {
        const data = await loyaltyApi.getUserPoints(user.id);
        setPoints(data.points || 0);
        setTier(data.tier || "Bronze");

        const rewardsData: Reward[] = await loyaltyApi.getRewards();
        setRewards(rewardsData || []);
      } catch (err) {
        console.error("Error loading loyalty data", err);
      } finally {
        setLoading(false);
      }
    };

    fetchLoyaltyData();
  }, [user]); // ✅ No unnecessary dependencies

  const handleRedeemReward = async (rewardId: string, pointsRequired: number) => {
    if (points < pointsRequired) {
      toast.error("Not enough points to redeem this reward");
      return;
    }

    try {
      if (!user) return;
      const result = await loyaltyApi.redeemReward(user.id, rewardId);
      if (result.success) {
        toast.success("Reward redeemed successfully!");
        setPoints(result.newPointsBalance);
        setTier(getTierFromPoints(result.newPointsBalance));
      } else {
        toast.error("Failed to redeem reward");
      }
    } catch (err) {
      console.error("Error redeeming reward", err);
      toast.error("Failed to redeem reward");
    }
  };

  const getNextTier = () => {
    if (tier === "Bronze") return { name: "Silver", points: 200 };
    if (tier === "Silver") return { name: "Gold", points: 500 };
    if (tier === "Gold") return { name: "Platinum", points: 1000 };
    return { name: "Platinum", points: 1000 };
  };

  const getTierFromPoints = (points: number): string => {
    if (points >= 1000) return "Platinum";
    if (points >= 500) return "Gold";
    if (points >= 200) return "Silver";
    return "Bronze";
  };

  const nextTier = getNextTier();
  const progress = tier === "Platinum" ? 100 : (points / nextTier.points) * 100;

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="skeleton h-8 w-48"></CardTitle>
          <CardDescription className="skeleton h-4 w-32"></CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="skeleton h-16 w-full"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Loyalty Program</CardTitle>
            <CardDescription>Earn points with every reservation</CardDescription>
          </div>
          <div className="flex items-center bg-primary/10 text-primary px-3 py-1 rounded-full">
            <Sparkles className="h-4 w-4 mr-1" />
            <span className="font-medium">{points} points</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <div className="flex justify-between mb-2">
            <div className="flex items-center">
              <Award className="h-5 w-5 mr-2 text-primary" />
              <span className="font-medium">{tier} Tier</span>
            </div>
            {tier !== "Platinum" && (
              <span className="text-sm text-muted-foreground">
                {nextTier.points - points} points to {nextTier.name}
              </span>
            )}
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <div>
          <h3 className="font-medium mb-3">Available Rewards</h3>
          <div className="grid gap-3">
            {rewards.length > 0 ? (
              rewards.map((reward) => (
                <div key={reward.id} className="flex justify-between items-center p-3 border rounded-lg">
                  <div>
                    <div className="font-medium">{reward.name}</div>
                    <div className="text-sm text-muted-foreground">{reward.description}</div>
                  </div>
                  <div className="flex items-center">
                    <div className="text-sm font-medium mr-3">
                      {reward.points_required} pts
                    </div>
                    <Button
                      size="sm"
                      variant={points >= reward.points_required ? "default" : "outline"}
                      disabled={points < reward.points_required}
                      onClick={() => handleRedeemReward(reward.id, reward.points_required)}
                    >
                      Redeem
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Gift className="mx-auto h-10 w-10 opacity-50 mb-2" />
                <p>No rewards available at the moment</p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter className="bg-muted/50 px-6 py-4 text-sm text-muted-foreground">
        Earn 10 points for each reservation and 1 point for every $5 spent
      </CardFooter>
    </Card>
  );
}
