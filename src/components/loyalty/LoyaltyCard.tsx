
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Sparkles, Award, Gift, TrendingUp, Check, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loyaltyApi } from "@/api/loyalty";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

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
  }, [user]);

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

  const getTierColor = () => {
    switch (tier) {
      case "Bronze": return "bg-amber-600";
      case "Silver": return "bg-slate-400";
      case "Gold": return "bg-yellow-500";
      case "Platinum": return "bg-purple-600";
    }
  };

  const getTierGradient = () => {
    switch (tier) {
      case "Bronze": return "from-amber-600/20 to-amber-600/5";
      case "Silver": return "from-slate-400/20 to-slate-400/5";
      case "Gold": return "from-yellow-500/20 to-yellow-500/5";
      case "Platinum": return "from-purple-600/20 to-purple-600/5";
    }
  };

  const nextTier = getNextTier();
  const progress = tier === "Platinum" ? 100 : (points / nextTier.points) * 100;

  if (loading) {
    return (
      <Card className="border border-border/60 shadow-md">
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
    <Card className="border border-border/60 shadow-md overflow-hidden">
      <div className={`absolute inset-0 bg-gradient-to-br ${getTierGradient()} pointer-events-none`}></div>
      <CardHeader className="relative">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-2xl font-bold">Loyalty Program</CardTitle>
            <CardDescription className="mt-1">Earn points with every reservation</CardDescription>
          </div>
          <div className="flex items-center bg-primary/10 text-primary px-4 py-2 rounded-full shadow-sm">
            <Sparkles className="h-5 w-5 mr-2" />
            <span className="font-bold text-lg">{points}</span>
            <span className="ml-1 text-sm font-medium">points</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-8 relative">
        <div className="bg-card/80 p-5 rounded-xl shadow-sm border border-border/40">
          <div className="flex justify-between mb-3">
            <div className="flex items-center">
              <div className={`${getTierColor()} text-white w-10 h-10 rounded-full flex items-center justify-center mr-3 shadow-md`}>
                <Award className="h-6 w-6" />
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Current Tier</span>
                <h3 className="text-xl font-bold">{tier}</h3>
              </div>
            </div>
            {tier !== "Platinum" && (
              <div className="text-right">
                <span className="text-sm text-muted-foreground">Next Tier</span>
                <h3 className="text-lg font-semibold">{nextTier.name}</h3>
              </div>
            )}
          </div>
          
          <div className="space-y-2">
            {tier !== "Platinum" && (
              <div className="flex justify-between text-sm mb-1">
                <span>{points} points</span>
                <span>{nextTier.points} points</span>
              </div>
            )}
            <Progress value={progress} className="h-2.5" />
            {tier !== "Platinum" && (
              <div className="flex items-center mt-2">
                <TrendingUp className="h-4 w-4 text-primary mr-1.5" />
                <span className="text-sm">
                  <span className="font-medium">{nextTier.points - points}</span> more points until {nextTier.name}
                </span>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center mb-4">
            <Gift className="h-5 w-5 text-primary mr-2" />
            <h3 className="text-lg font-semibold">Available Rewards</h3>
          </div>
          
          <div className="grid gap-4">
            {rewards.length > 0 ? (
              rewards.map((reward) => (
                <div 
                  key={reward.id} 
                  className="bg-card/80 flex justify-between items-center p-4 rounded-xl border border-border/40 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div>
                    <div className="font-semibold mb-1">{reward.name}</div>
                    <div className="text-sm text-muted-foreground">{reward.description}</div>
                  </div>
                  <div className="flex items-center">
                    <div className={`text-sm font-medium mr-4 px-3 py-1 rounded-full ${points >= reward.points_required ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                      {reward.points_required} pts
                    </div>
                    <Button
                      size="sm"
                      variant={points >= reward.points_required ? "default" : "outline"}
                      disabled={points < reward.points_required}
                      onClick={() => handleRedeemReward(reward.id, reward.points_required)}
                      className="shadow-sm"
                    >
                      {points >= reward.points_required ? 
                        <><Check className="mr-1 h-4 w-4" /> Redeem</> : 
                        "Redeem"}
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <Alert variant="default" className="bg-muted/50">
                <div className="text-center py-6">
                  <Gift className="mx-auto h-12 w-12 opacity-50 mb-3 text-muted-foreground" />
                  <AlertDescription className="text-muted-foreground">
                    No rewards available at the moment. Check back soon!
                  </AlertDescription>
                </div>
              </Alert>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter className="bg-muted/40 px-6 py-4 text-sm text-muted-foreground flex items-center justify-between border-t border-border/40 relative">
        <div className="flex items-center">
          <Shield className="h-4 w-4 mr-2 text-primary" />
          <span>Earn 10 points for each reservation and 1 point for every $5 spent</span>
        </div>
      </CardFooter>
    </Card>
  );
}
