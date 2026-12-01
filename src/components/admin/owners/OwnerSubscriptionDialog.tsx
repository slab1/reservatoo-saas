import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { addMonths, subDays } from "date-fns";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  CalendarPlus,
  Ban,
  AlertTriangle,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { notificationsApi } from "@/api/notifications";
import { UserWithRoleProfile } from "@/api/userRole";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface OwnerPartner {
  id: string;
  user_id: string | null;
  business_name: string;
  business_email: string;
  subscription_plan_id: string | null;
  subscription_status: string | null;
  onboarding_completed: boolean | null;
  trial_end_date: string | null;
  subscription_end_date: string | null;
  subscription_plans?: {
    id: string;
    name: string;
    price_monthly: number;
  } | null;
}

export interface OwnerPlan {
  id: string;
  name: string;
  price_monthly: number;
}

interface OwnerSubscriptionDialogProps {
  owner: UserWithRoleProfile;
  partner: OwnerPartner | null;
  plans: OwnerPlan[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
}

const toDateInput = (value: string | null) =>
  value ? value.split("T")[0] : "";

export function getSubscriptionStatusBadge(status: string | null) {
  if (!status) return <Badge variant="secondary">None</Badge>;
  switch (status) {
    case "active":
      return <Badge className="bg-green-500">Active</Badge>;
    case "trial":
    case "trialing":
      return <Badge className="bg-blue-500">Trial</Badge>;
    case "expired":
      return <Badge variant="destructive">Expired</Badge>;
    case "cancelled":
      return <Badge variant="outline">Cancelled</Badge>;
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

export function OwnerSubscriptionDialog({
  owner,
  partner,
  plans,
  open,
  onOpenChange,
  onChanged,
}: OwnerSubscriptionDialogProps) {
  const queryClient = useQueryClient();
  const [planId, setPlanId] = useState("none");
  const [status, setStatus] = useState("none");
  const [onboarding, setOnboarding] = useState(false);
  const [trialEnd, setTrialEnd] = useState("");
  const [subEnd, setSubEnd] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setPlanId(partner?.subscription_plan_id || "none");
      setStatus(partner?.subscription_status || "none");
      setOnboarding(!!partner?.onboarding_completed);
      setTrialEnd(toDateInput(partner?.trial_end_date ?? null));
      setSubEnd(toDateInput(partner?.subscription_end_date ?? null));
    }
  }, [open, partner]);

  const ownerName =
    `${owner.profiles?.first_name || ""} ${owner.profiles?.last_name || ""}`.trim() ||
    "this owner";

  const notifyOwner = async (title: string, message: string) => {
    if (!owner.user_id) return;
    await notificationsApi.createNotification({
      user_id: owner.user_id,
      type: "system_announcement",
      title,
      message,
      read: false,
      data: partner ? { partner_id: partner.id } : undefined,
    });
  };

  const applyUpdate = async (
    fields: Record<string, unknown>,
    successMessage: string,
    notification?: { title: string; message: string }
  ) => {
    if (!partner) return;
    setSaving(true);
    try {
      const { error } = await (supabase as any)
        .from("restaurant_partners")
        .update({ ...fields, updated_at: new Date().toISOString() })
        .eq("id", partner.id);
      if (error) throw error;

      if (notification) await notifyOwner(notification.title, notification.message);

      toast.success(successMessage);
      queryClient.invalidateQueries({ queryKey: ["owner-subscriptions-batch"] });
      queryClient.invalidateQueries({ queryKey: ["partner-subscription", owner.user_id] });
      onChanged();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update subscription");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!partner) return;
    await applyUpdate(
      {
        subscription_plan_id: planId === "none" ? null : planId,
        subscription_status: status === "none" ? null : status,
        onboarding_completed: onboarding,
        trial_end_date: trialEnd || null,
        subscription_end_date: subEnd || null,
      },
      "Subscription updated successfully",
      {
        title: "Subscription Updated",
        message: `An administrator updated the subscription for ${partner.business_name}.`,
      }
    );
  };

  const handleCreatePartner = async () => {
    setSaving(true);
    try {
      const { error } = await (supabase as any)
        .from("restaurant_partners")
        .insert([
          {
            user_id: owner.user_id,
            subscription_status: "trialing",
            business_name: `${ownerName} Business`,
            business_email: owner.profiles?.email || "",
          },
        ] as any);
      if (error) throw error;

      toast.success("Partner record created");
      queryClient.invalidateQueries({ queryKey: ["owner-subscriptions-batch"] });
      queryClient.invalidateQueries({ queryKey: ["partner-subscription", owner.user_id] });
      onChanged();
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to create partner record");
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = () =>
    applyUpdate(
      {
        subscription_status: "active",
        subscription_end_date: addMonths(new Date(), 1).toISOString(),
      },
      "Subscription activated for 1 month",
      {
        title: "Subscription Activated",
        message: `Your subscription for ${partner?.business_name} is now active until ${addMonths(
          new Date(),
          1
        ).toLocaleDateString()}.`,
      }
    );

  const handleExtend = () => {
    const base = partner?.subscription_end_date
      ? new Date(partner.subscription_end_date)
      : new Date();
    const next = addMonths(base, 1);
    return applyUpdate(
      {
        subscription_status: "active",
        subscription_end_date: next.toISOString(),
      },
      "Subscription extended by 1 month",
      {
        title: "Subscription Extended",
        message: `Your subscription for ${partner?.business_name} was extended until ${next.toLocaleDateString()}.`,
      }
    );
  };

  const handleCancel = () =>
    applyUpdate(
      { subscription_status: "cancelled" },
      "Subscription cancelled",
      {
        title: "Subscription Cancelled",
        message: `Your subscription for ${partner?.business_name} has been cancelled by an administrator.`,
      }
    );

  const handleExpire = () =>
    applyUpdate(
      {
        subscription_status: "expired",
        trial_end_date: subDays(new Date(), 1).toISOString(),
      },
      "Subscription marked as expired",
      {
        title: "Subscription Expired",
        message: `Your subscription for ${partner?.business_name} has expired. Please upgrade to continue.`,
      }
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Manage Subscription</DialogTitle>
          <DialogDescription>
            Monitor and control the subscription for {ownerName}
            {owner.profiles?.email ? ` (${owner.profiles.email})` : ""}
          </DialogDescription>
        </DialogHeader>

        {!partner ? (
          <div className="grid gap-4 py-4">
            <p className="text-sm text-muted-foreground">
              This owner has no partner/subscription record yet. Create one to
              start monitoring and controlling their subscription.
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button onClick={handleCreatePartner} disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Partner Record
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <>
            <div className="grid gap-4 py-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Current status</span>
                {getSubscriptionStatusBadge(partner.subscription_status)}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="owner-plan">Subscription Plan</Label>
                <Select value={planId} onValueChange={setPlanId}>
                  <SelectTrigger id="owner-plan">
                    <SelectValue placeholder="Select a plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Plan</SelectItem>
                    {plans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name} (${plan.price_monthly}/mo)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="owner-status">Subscription Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="owner-status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="trial">Trial</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="owner-onboarding">Onboarding Completed</Label>
                <Switch
                  id="owner-onboarding"
                  checked={onboarding}
                  onCheckedChange={setOnboarding}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="owner-trial-end">Trial End Date</Label>
                <Input
                  id="owner-trial-end"
                  type="date"
                  value={trialEnd}
                  onChange={(e) => setTrialEnd(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="owner-sub-end">Subscription End Date</Label>
                <Input
                  id="owner-sub-end"
                  type="date"
                  value={subEnd}
                  onChange={(e) => setSubEnd(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleActivate}
                  disabled={saving}
                >
                  <CheckCircle2 className="mr-1 h-4 w-4 text-indigo-500" />
                  Activate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExtend}
                  disabled={saving}
                >
                  <CalendarPlus className="mr-1 h-4 w-4 text-blue-500" />
                  Extend +1 mo
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  <Ban className="mr-1 h-4 w-4 text-orange-500" />
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExpire}
                  disabled={saving}
                >
                  <AlertTriangle className="mr-1 h-4 w-4 text-red-500" />
                  Expire
                </Button>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="mr-2 h-4 w-4" />
                )}
                Save Changes
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
