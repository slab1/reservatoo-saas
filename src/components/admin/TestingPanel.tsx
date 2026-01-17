
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Loader2, ShieldCheck, RefreshCw, CreditCard, CheckCircle2, AlertTriangle, UserPlus, Trash2, History } from "lucide-react";
import { format, subDays, addMonths } from "date-fns";

export const TestingPanel = () => {
  const [partners, setPartners] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPartner, setSelectedPartner] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const { toast } = useToast();

  // Edit Form states
  const [editPlanId, setEditPlanId] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editOnboarding, setEditOnboarding] = useState(false);
  const [editTrialEnd, setEditTrialEnd] = useState("");
  const [editSubEnd, setEditSubEnd] = useState("");
  
  // Create Form states
  const [newBusinessName, setNewBusinessName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPlanId, setNewPlanId] = useState("");
  
  const [updating, setUpdating] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const { data: partnerData, error: partnerError } = await supabase
        .from('restaurant_partners')
        .select(`
          *,
          subscription_plans (
            id,
            name
          )
        `)
        .order('created_at', { ascending: false });

      if (partnerError) throw partnerError;
      setPartners(partnerData || []);

      const { data: planData, error: planError } = await supabase
        .from('subscription_plans')
        .select('id, name')
        .eq('is_active', true);

      if (planError) throw planError;
      setPlans(planData || []);
    } catch (error: any) {
      toast({
        title: "Error fetching data",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleEditClick = (partner: any) => {
    setSelectedPartner(partner);
    setEditPlanId(partner.subscription_plan_id || "");
    setEditStatus(partner.subscription_status || "");
    setEditOnboarding(!!partner.onboarding_completed);
    setEditTrialEnd(partner.trial_end_date ? partner.trial_end_date.split('T')[0] : "");
    setEditSubEnd(partner.subscription_end_date ? partner.subscription_end_date.split('T')[0] : "");
    setIsEditDialogOpen(true);
  };

  const handleUpdatePartner = async () => {
    if (!selectedPartner) return;
    
    try {
      setUpdating(true);
      const { error } = await supabase
        .from('restaurant_partners')
        .update({
          subscription_plan_id: editPlanId || null,
          subscription_status: editStatus || null,
          onboarding_completed: editOnboarding,
          trial_end_date: editTrialEnd || null,
          subscription_end_date: editSubEnd || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedPartner.id);

      if (error) throw error;

      toast({
        title: "Partner Updated",
        description: "The subscription details have been updated successfully.",
      });
      
      setIsEditDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleCreateTestPartner = async () => {
    try {
      setUpdating(true);
      if (!newBusinessName || !newEmail || !newPlanId) {
        toast({
          title: "Missing fields",
          description: "Please fill in all required fields for the test partner.",
          variant: "destructive",
        });
        return;
      }

      const { data, error } = await supabase
        .from('restaurant_partners')
        .insert({
          business_name: newBusinessName,
          business_email: newEmail,
          business_phone: "+1555000000",
          contact_name: "Test User",
          subscription_plan_id: newPlanId,
          subscription_status: 'trial',
          trial_end_date: addMonths(new Date(), 1).toISOString(),
          onboarding_completed: false,
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Test Partner Created",
        description: `Successfully created test partner: ${newBusinessName}`,
      });
      
      setIsCreateDialogOpen(false);
      setNewBusinessName("");
      setNewEmail("");
      setNewPlanId("");
      fetchData();
    } catch (error: any) {
      toast({
        title: "Creation Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const simulatePayment = async (partner: any, success: boolean = true) => {
    try {
      setUpdating(true);
      const nextMonth = addMonths(new Date(), 1);
      
      const updateData = success ? {
        subscription_status: 'active',
        subscription_end_date: nextMonth.toISOString(),
        updated_at: new Date().toISOString()
      } : {
        subscription_status: 'expired',
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('restaurant_partners')
        .update(updateData)
        .eq('id', partner.id);

      if (error) throw error;

      toast({
        title: success ? "Payment Simulated" : "Payment Failed Simulated",
        description: success 
          ? "Subscription set to active for 1 month." 
          : "Subscription set to expired.",
        variant: success ? "default" : "destructive",
      });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Simulation Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const simulateTrialExpiry = async (partner: any) => {
    try {
      setUpdating(true);
      const yesterday = subDays(new Date(), 1);
      
      const { error } = await supabase
        .from('restaurant_partners')
        .update({
          subscription_status: 'expired',
          trial_end_date: yesterday.toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', partner.id);

      if (error) throw error;

      toast({
        title: "Trial Expiry Simulated",
        description: "Trial period set to expired (yesterday).",
        variant: "destructive",
      });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Simulation Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const activateAccount = async (partner: any) => {
    try {
      setUpdating(true);
      const { error } = await supabase
        .from('restaurant_partners')
        .update({
          subscription_status: 'active',
          onboarding_completed: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', partner.id);

      if (error) throw error;

      toast({
        title: "Account Activated",
        description: "Partner is now active and onboarding is complete.",
      });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Activation Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleDeletePartner = async (partner: any) => {
    if (!confirm(`Are you sure you want to delete ${partner.business_name}?`)) return;
    
    try {
      setUpdating(true);
      const { error } = await supabase
        .from('restaurant_partners')
        .delete()
        .eq('id', partner.id);

      if (error) throw error;

      toast({
        title: "Partner Deleted",
        description: "The partner account has been removed.",
      });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Delete Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return <Badge className="bg-green-500">Active</Badge>;
      case 'trial': return <Badge className="bg-blue-500">Trial</Badge>;
      case 'expired': return <Badge variant="destructive">Expired</Badge>;
      case 'cancelled': return <Badge variant="outline">Cancelled</Badge>;
      default: return <Badge variant="secondary">{status || 'None'}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-2">Admin Testing Panel</h2>
          <p className="text-muted-foreground">
            Simulate subscription scenarios and manage partner accounts for testing
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setIsCreateDialogOpen(true)}>
            <UserPlus className="h-4 w-4 mr-2" />
            Create Test Partner
          </Button>
          <Button variant="outline" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Restaurant Partners</CardTitle>
          <CardDescription>
            Manage and test subscription states for registered partners
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Business Name</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Trial End</TableHead>
                  <TableHead>Sub End</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {partners.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No partners found
                    </TableCell>
                  </TableRow>
                ) : (
                  partners.map((partner) => (
                    <TableRow key={partner.id}>
                      <TableCell className="font-medium">
                        {partner.business_name || 'N/A'}
                        <div className="text-xs text-muted-foreground font-normal">
                          {partner.user_id ? `User: ${partner.user_id.substring(0, 8)}...` : 'No User ID'}
                        </div>
                      </TableCell>
                      <TableCell>{partner.subscription_plans?.name || 'No Plan'}</TableCell>
                      <TableCell>{getStatusBadge(partner.subscription_status)}</TableCell>
                      <TableCell>
                        {partner.trial_end_date ? format(new Date(partner.trial_end_date), 'MMM d, yyyy') : '-'}
                      </TableCell>
                      <TableCell>
                        {partner.subscription_end_date ? format(new Date(partner.subscription_end_date), 'MMM d, yyyy') : '-'}
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => simulatePayment(partner, true)}
                          title="Simulate Success Payment"
                          disabled={updating}
                        >
                          <CreditCard className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => simulatePayment(partner, false)}
                          title="Simulate Failed Payment"
                          disabled={updating}
                        >
                          <AlertTriangle className="h-4 w-4 text-orange-500" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => simulateTrialExpiry(partner)}
                          title="Simulate Trial Expiry"
                          disabled={updating}
                        >
                          <History className="h-4 w-4 text-blue-500" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => activateAccount(partner)}
                          title="Activate Account & Complete Onboarding"
                          disabled={updating}
                        >
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleEditClick(partner)}
                          disabled={updating}
                        >
                          Edit
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleDeletePartner(partner)}
                          disabled={updating}
                          title="Delete Partner"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create Test Partner</DialogTitle>
            <DialogDescription>
              Add a new partner account for testing purposes
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="newName">Business Name</Label>
              <Input 
                id="newName" 
                placeholder="e.g. Test Bistro" 
                value={newBusinessName} 
                onChange={(e) => setNewBusinessName(e.target.value)} 
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="newEmail">Business Email</Label>
              <Input 
                id="newEmail" 
                type="email" 
                placeholder="test@example.com" 
                value={newEmail} 
                onChange={(e) => setNewEmail(e.target.value)} 
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="newPlan">Initial Plan</Label>
              <Select value={newPlanId} onValueChange={setNewPlanId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a plan" />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateTestPartner} disabled={updating}>
              {updating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Partner
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Partner Subscription</DialogTitle>
            <DialogDescription>
              Modify subscription details for {selectedPartner?.business_name}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="plan">Subscription Plan</Label>
              <Select value={editPlanId} onValueChange={setEditPlanId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a plan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No Plan</SelectItem>
                  {plans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="onboarding">Onboarding Completed</Label>
              <Switch 
                id="onboarding" 
                checked={editOnboarding} 
                onCheckedChange={setEditOnboarding} 
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status">Subscription Status</Label>
              <Select value={editStatus} onValueChange={setEditStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="trial">Trial</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="trialEnd">Trial End Date</Label>
              <Input 
                id="trialEnd" 
                type="date" 
                value={editTrialEnd} 
                onChange={(e) => setEditTrialEnd(e.target.value)} 
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="subEnd">Subscription End Date</Label>
              <Input 
                id="subEnd" 
                type="date" 
                value={editSubEnd} 
                onChange={(e) => setEditSubEnd(e.target.value)} 
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdatePartner} disabled={updating}>
              {updating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
