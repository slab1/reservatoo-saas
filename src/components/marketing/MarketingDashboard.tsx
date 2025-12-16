
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { 
  TrendingUp, 
  Users, 
  Mail, 
  Calendar,
  DollarSign,
  Target,
  BarChart3,
  PieChart,
  Megaphone,
  Gift,
  Star,
  MessageSquare
} from "lucide-react";
import { MarketingCampaignManager } from "./MarketingCampaignManager";
import { PromotionManager } from "./PromotionManager";
import { CustomerInsights } from "./CustomerInsights";
import { SocialMediaManager } from "./SocialMediaManager";

export function MarketingDashboard({ restaurantId }: { restaurantId: string }) {
  const [activeTab, setActiveTab] = useState("overview");
  const { user } = useAuth();

  const { data: marketingStats } = useQuery({
    queryKey: ["marketing-stats", restaurantId],
    queryFn: async () => {
      // Fetch marketing statistics
      const [campaignsResult, promotionsResult, subscribersResult] = await Promise.all([
        (supabase as any)
          .from("marketing_campaigns")
          .select("*")
          .eq("restaurant_id", restaurantId),
        (supabase as any)
          .from("promotions")
          .select("*")
          .eq("restaurant_id", restaurantId),
        (supabase as any)
          .from("marketing_subscribers")
          .select("*")
          .eq("restaurant_id", restaurantId)
      ]);

      return {
        campaigns: campaignsResult.data || [],
        promotions: promotionsResult.data || [],
        subscribers: subscribersResult.data || [],
      };
    },
  });

  const stats = [
    {
      title: "Active Campaigns",
      value: marketingStats?.campaigns.filter((c: any) => c.status === "active").length || 0,
      icon: Megaphone,
      color: "text-blue-600",
      bg: "bg-blue-100",
    },
    {
      title: "Email Subscribers",
      value: marketingStats?.subscribers.length || 0,
      icon: Mail,
      color: "text-green-600",
      bg: "bg-green-100",
    },
    {
      title: "Active Promotions",
      value: marketingStats?.promotions.filter((p: any) => p.status === "active").length || 0,
      icon: Gift,
      color: "text-purple-600",
      bg: "bg-purple-100",
    },
    {
      title: "This Month's ROI",
      value: "24%",
      icon: TrendingUp,
      color: "text-orange-600",
      bg: "bg-orange-100",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Marketing Hub</h1>
          <p className="text-muted-foreground">
            Manage campaigns, promotions, and customer engagement
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
          <TabsTrigger value="promotions">Promotions</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
          <TabsTrigger value="social">Social</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{stat.title}</p>
                      <p className="text-2xl font-bold">{stat.value}</p>
                    </div>
                    <div className={`p-2 rounded-lg ${stat.bg}`}>
                      <stat.icon className={`h-5 w-5 ${stat.color}`} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Recent Campaigns
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {marketingStats?.campaigns.slice(0, 3).map((campaign: any) => (
                    <div key={campaign.id} className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">{campaign.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {campaign.campaign_type}
                        </p>
                      </div>
                      <Badge 
                        variant={campaign.status === "active" ? "default" : "secondary"}
                      >
                        {campaign.status}
                      </Badge>
                    </div>
                  ))}
                  {(!marketingStats?.campaigns || marketingStats.campaigns.length === 0) && (
                    <p className="text-muted-foreground text-center py-4">
                      No campaigns yet
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gift className="h-5 w-5" />
                  Active Promotions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {marketingStats?.promotions
                    .filter((p: any) => p.status === "active")
                    .slice(0, 3)
                    .map((promotion: any) => (
                      <div key={promotion.id} className="flex justify-between items-center">
                        <div>
                          <p className="font-medium">{promotion.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {promotion.discount_type === "percentage" 
                              ? `${promotion.discount_value}% off`
                              : `$${promotion.discount_value} off`
                            }
                          </p>
                        </div>
                        <Badge variant="default">Active</Badge>
                      </div>
                    ))}
                  {(!marketingStats?.promotions || 
                    marketingStats.promotions.filter((p: any) => p.status === "active").length === 0) && (
                    <p className="text-muted-foreground text-center py-4">
                      No active promotions
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common marketing tasks to help grow your business
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button 
                  variant="outline" 
                  className="h-auto p-4 flex flex-col items-center gap-2"
                  onClick={() => setActiveTab("campaigns")}
                >
                  <Megaphone className="h-6 w-6" />
                  <span className="text-sm">New Campaign</span>
                </Button>
                
                <Button 
                  variant="outline" 
                  className="h-auto p-4 flex flex-col items-center gap-2"
                  onClick={() => setActiveTab("promotions")}
                >
                  <Gift className="h-6 w-6" />
                  <span className="text-sm">Create Promotion</span>
                </Button>
                
                <Button 
                  variant="outline" 
                  className="h-auto p-4 flex flex-col items-center gap-2"
                  onClick={() => setActiveTab("insights")}
                >
                  <BarChart3 className="h-6 w-6" />
                  <span className="text-sm">View Analytics</span>
                </Button>
                
                <Button 
                  variant="outline" 
                  className="h-auto p-4 flex flex-col items-center gap-2"
                  onClick={() => setActiveTab("social")}
                >
                  <MessageSquare className="h-6 w-6" />
                  <span className="text-sm">Social Media</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="campaigns">
          <MarketingCampaignManager restaurantId={restaurantId} />
        </TabsContent>

        <TabsContent value="promotions">
          <PromotionManager restaurantId={restaurantId} />
        </TabsContent>

        <TabsContent value="insights">
          <CustomerInsights restaurantId={restaurantId} />
        </TabsContent>

        <TabsContent value="social">
          <SocialMediaManager restaurantId={restaurantId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
