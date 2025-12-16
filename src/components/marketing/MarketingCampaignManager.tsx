import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { 
  Megaphone, 
  Plus, 
  Edit, 
  Trash2, 
  Calendar, 
  Users, 
  Mail,
  TrendingUp,
  Eye,
  Clock,
  Target
} from "lucide-react";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import { format } from "date-fns";

type CampaignType = 'email' | 'social' | 'promotion' | 'event';
type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed';

interface MarketingCampaign {
  id: string;
  restaurant_id: string;
  title: string;
  description: string | null;
  campaign_type: CampaignType;
  status: CampaignStatus;
  start_date: string;
  end_date: string;
  target_audience: string | null;
  budget: number;
  created_at: string;
  updated_at: string;
  metrics?: {
    impressions: number;
    clicks: number;
    conversions: number;
  };
}

export function MarketingCampaignManager({ restaurantId }: { restaurantId: string }) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<MarketingCampaign | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    campaign_type: "email" as CampaignType,
    target_audience: "",
    budget: 0,
    start_date: new Date(),
    end_date: new Date(),
  });

  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ["marketing-campaigns", restaurantId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("marketing_campaigns")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []).map((campaign: any) => ({
        ...campaign,
        metrics: {
          impressions: 0,
          clicks: 0,
          conversions: 0
        }
      })) as MarketingCampaign[];
    },
  });

  const createCampaignMutation = useMutation({
    mutationFn: async (campaignData: typeof formData) => {
      const { data, error } = await (supabase as any)
        .from("marketing_campaigns")
        .insert({
          restaurant_id: restaurantId,
          title: campaignData.title,
          description: campaignData.description,
          campaign_type: campaignData.campaign_type,
          target_audience: campaignData.target_audience,
          budget: campaignData.budget,
          start_date: campaignData.start_date.toISOString(),
          end_date: campaignData.end_date.toISOString(),
          status: "draft",
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-campaigns", restaurantId] });
      toast({ title: "Campaign created successfully!" });
      setIsCreateDialogOpen(false);
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Error creating campaign",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateCampaignMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<MarketingCampaign> }) => {
      const { data, error } = await (supabase as any)
        .from("marketing_campaigns")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-campaigns", restaurantId] });
      toast({ title: "Campaign updated successfully!" });
    },
  });

  const deleteCampaignMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("marketing_campaigns")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing-campaigns", restaurantId] });
      toast({ title: "Campaign deleted successfully!" });
    },
  });

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      campaign_type: "email",
      target_audience: "",
      budget: 0,
      start_date: new Date(),
      end_date: new Date(),
    });
    setEditingCampaign(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCampaign) {
      updateCampaignMutation.mutate({
        id: editingCampaign.id,
        updates: {
          title: formData.title,
          description: formData.description,
          campaign_type: formData.campaign_type,
          target_audience: formData.target_audience,
          budget: formData.budget,
          start_date: formData.start_date.toISOString(),
          end_date: formData.end_date.toISOString(),
        },
      });
    } else {
      createCampaignMutation.mutate(formData);
    }
  };

  const getCampaignTypeIcon = (type: string) => {
    switch (type) {
      case "email": return <Mail className="h-4 w-4" />;
      case "social": return <Users className="h-4 w-4" />;
      case "promotion": return <Target className="h-4 w-4" />;
      case "event": return <Calendar className="h-4 w-4" />;
      default: return <Megaphone className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800";
      case "draft": return "bg-gray-100 text-gray-800";
      case "paused": return "bg-yellow-100 text-yellow-800";
      case "completed": return "bg-blue-100 text-blue-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return <div>Loading campaigns...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Megaphone className="h-6 w-6" />
            Marketing Campaigns
          </h2>
          <p className="text-muted-foreground">
            Create and manage marketing campaigns to promote your restaurant
          </p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Campaign
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingCampaign ? "Edit Campaign" : "Create New Campaign"}
              </DialogTitle>
              <DialogDescription>
                Set up a marketing campaign to reach your target audience
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Campaign Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Spring Special Promotion"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="campaign_type">Campaign Type</Label>
                  <Select
                    value={formData.campaign_type}
                    onValueChange={(value: CampaignType) => setFormData(prev => ({ ...prev, campaign_type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="email">Email Marketing</SelectItem>
                      <SelectItem value="social">Social Media</SelectItem>
                      <SelectItem value="promotion">Promotional Offer</SelectItem>
                      <SelectItem value="event">Event Marketing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe your campaign goals and messaging..."
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="target_audience">Target Audience</Label>
                  <Input
                    id="target_audience"
                    value={formData.target_audience}
                    onChange={(e) => setFormData(prev => ({ ...prev, target_audience: e.target.value }))}
                    placeholder="e.g., Regular customers, New customers"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="budget">Budget ($)</Label>
                  <Input
                    id="budget"
                    type="number"
                    value={formData.budget}
                    onChange={(e) => setFormData(prev => ({ ...prev, budget: parseFloat(e.target.value) || 0 }))}
                    placeholder="500"
                    min="0"
                    step="0.01"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <DatePicker
                    date={formData.start_date}
                    onSelect={(date) => date && setFormData(prev => ({ ...prev, start_date: date }))}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <DatePicker
                    date={formData.end_date}
                    onSelect={(date) => date && setFormData(prev => ({ ...prev, end_date: date }))}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createCampaignMutation.isPending || updateCampaignMutation.isPending}
                >
                  {editingCampaign ? "Update Campaign" : "Create Campaign"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {campaigns?.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Megaphone className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No campaigns yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first marketing campaign to start promoting your restaurant
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Campaign
              </Button>
            </CardContent>
          </Card>
        ) : (
          campaigns?.map((campaign) => (
            <Card key={campaign.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    {getCampaignTypeIcon(campaign.campaign_type)}
                    <div>
                      <CardTitle className="text-lg">{campaign.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {campaign.description}
                      </CardDescription>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(campaign.status)}>
                      {campaign.status}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const campaignToEdit: MarketingCampaign = {
                          ...campaign,
                          campaign_type: campaign.campaign_type as CampaignType,
                          status: campaign.status as CampaignStatus,
                          metrics: campaign.metrics || {
                            impressions: 0,
                            clicks: 0,
                            conversions: 0
                          }
                        };
                        setEditingCampaign(campaignToEdit);
                        setFormData({
                          title: campaign.title,
                          description: campaign.description || "",
                          campaign_type: campaign.campaign_type as CampaignType,
                          target_audience: campaign.target_audience || "",
                          budget: campaign.budget,
                          start_date: new Date(campaign.start_date),
                          end_date: new Date(campaign.end_date),
                        });
                        setIsCreateDialogOpen(true);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteCampaignMutation.mutate(campaign.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="grid grid-cols-4 gap-4 mb-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {campaign.metrics?.impressions || 0}
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                      <Eye className="h-3 w-3" />
                      Impressions
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {campaign.metrics?.clicks || 0}
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                      <TrendingUp className="h-3 w-3" />
                      Clicks
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {campaign.metrics?.conversions || 0}
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center justify-center gap-1">
                      <Target className="h-3 w-3" />
                      Conversions
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      ${campaign.budget}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Budget
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {format(new Date(campaign.start_date), "MMM d")} - {format(new Date(campaign.end_date), "MMM d, yyyy")}
                  </div>
                  <div>
                    Target: {campaign.target_audience}
                  </div>
                </div>
                
                <div className="mt-4 flex gap-2">
                  <Button
                    size="sm"
                    variant={campaign.status === "active" ? "outline" : "default"}
                    onClick={() => updateCampaignMutation.mutate({
                      id: campaign.id,
                      updates: { status: campaign.status === "active" ? "paused" : "active" }
                    })}
                  >
                    {campaign.status === "active" ? "Pause" : "Activate"}
                  </Button>
                  
                  {campaign.campaign_type === "email" && (
                    <Button size="sm" variant="outline">
                      <Mail className="h-3 w-3 mr-1" />
                      Send Test Email
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
