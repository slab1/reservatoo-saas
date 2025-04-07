
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { loyaltyApi } from "@/api/loyalty";

export function LoyaltyProgramSummary() {
  const { user } = useAuth();
  
  const { data, isLoading, error } = useQuery({
    queryKey: ["loyalty", user?.id],
    queryFn: () => user?.id ? loyaltyApi.getLoyaltyPoints(user.id) : null,
    enabled: !!user?.id
  });
  
  const getTierDetails = () => {
    const tier = data?.tier || 'Bronze';
    switch (tier) {
      case 'Gold':
        return { 
          name: 'Gold', 
          color: 'bg-yellow-500',
          textColor: 'text-yellow-800',
          nextTier: 'Platinum',
          nextPoints: 1000,
          progress: 75
        };
      case 'Silver':
        return { 
          name: 'Silver', 
          color: 'bg-gray-300',
          textColor: 'text-gray-800',
          nextTier: 'Gold',
          nextPoints: 500, 
          progress: 50
        };
      case 'Platinum':
        return { 
          name: 'Platinum', 
          color: 'bg-purple-300',
          textColor: 'text-purple-800',
          nextTier: null,
          nextPoints: null,
          progress: 100
        };
      default: // Bronze
        return { 
          name: 'Bronze', 
          color: 'bg-amber-700',
          textColor: 'text-amber-900',
          nextTier: 'Silver',
          nextPoints: 200,
          progress: 25
        };
    }
  };
  
  const tierDetails = getTierDetails();
  
  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Loyalty Program</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }
  
  if (error || !data) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Loyalty Program</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Join our loyalty program to earn points and get exclusive rewards!</p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center justify-between">
          <span>Loyalty Program</span>
          <Badge className={`${tierDetails.color} ${tierDetails.textColor}`}>
            {tierDetails.name}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <p className="font-medium">{data.points} points</p>
            <Progress value={tierDetails.progress} className="h-2 mt-2" />
            
            {tierDetails.nextTier && (
              <p className="text-xs text-muted-foreground mt-2">
                {tierDetails.nextPoints! - data.points} more points until {tierDetails.nextTier}
              </p>
            )}
          </div>
          
          <div className="text-sm">
            <p className="text-muted-foreground">Earn points with each reservation and redeem them for exclusive rewards!</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
