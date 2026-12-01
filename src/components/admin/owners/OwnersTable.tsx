import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { CreditCard, Store } from "lucide-react";

import { userRoleApi, UserWithRoleProfile } from "@/api/userRole";
import { roleApi } from "@/api/role";
import { isApiError } from "@/api/utils";
import { UserRole } from "@/api/types";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { getRoleBadgeStyles } from "@/lib/roleStyles";
import { canManageSubscriptions } from "@/lib/permissions";
import {
  OwnerSubscriptionDialog,
  getSubscriptionStatusBadge,
  OwnerPartner,
  OwnerPlan,
} from "./OwnerSubscriptionDialog";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { UserSearchInput, UserTableRow } from "../users";

interface OwnerRestaurant {
  id: string;
  name: string;
  admin_id: string | null;
  status?: "pending" | "approved" | "rejected";
  is_active?: boolean;
}

export function OwnersTable() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [subscriptionOwner, setSubscriptionOwner] =
    useState<UserWithRoleProfile | null>(null);
  const { user: currentUser } = useAuth();
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const {
    data: owners = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["owners"],
    queryFn: async () => {
      const userData = await userRoleApi.getAllRoles();
      if (isApiError(userData)) return [];
      return ((userData || []) as UserWithRoleProfile[]).filter(
        (u) => u.role === "restaurant_owner"
      );
    },
  });

  const ownerIds = owners.map((o) => o.user_id);

  const { data: ownerRestaurants = [] } = useQuery({
    queryKey: ["owner-restaurants-batch", ownerIds.join(",")],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("restaurants")
        .select("id, name, admin_id, status, is_active")
        .in("admin_id", ownerIds);

      if (error) throw error;
      return (data || []) as OwnerRestaurant[];
    },
    enabled: ownerIds.length > 0,
  });

  const restaurantsByOwner = ownerRestaurants.reduce<
    Record<string, OwnerRestaurant[]>
  >((acc, r) => {
    const key = r.admin_id || "";
    (acc[key] = acc[key] || []).push(r);
    return acc;
  }, {});

  const { data: ownerPartners = [], refetch: refetchPartners } = useQuery({
    queryKey: ["owner-subscriptions-batch", ownerIds.join(",")],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("restaurant_partners")
        .select(
          "id, user_id, business_name, business_email, subscription_plan_id, subscription_status, onboarding_completed, trial_end_date, subscription_end_date, subscription_plans (id, name, price_monthly)"
        )
        .in("user_id", ownerIds);

      if (error) throw error;
      return (data || []) as OwnerPartner[];
    },
    enabled: ownerIds.length > 0,
  });

  const { data: activePlans = [] } = useQuery({
    queryKey: ["owner-subscription-plans-all"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("subscription_plans")
        .select("id, name, price_monthly")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return (data || []) as OwnerPlan[];
    },
  });

  const partnersByOwner = ownerPartners.reduce<Record<string, OwnerPartner>>(
    (acc, p) => {
      if (p.user_id) acc[p.user_id] = p;
      return acc;
    },
    {}
  );

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (!currentUser) return;

    if (
      userId === currentUser.id &&
      currentUser.role === "superadmin" &&
      newRole !== "superadmin"
    ) {
      toast.error("Superadmins cannot downgrade their own role");
      return;
    }

    const canManage = await roleApi.canManageRole(
      currentUser.role as UserRole,
      newRole as UserRole
    );
    if (!canManage) {
      toast.error("You don't have permission to assign this role");
      return;
    }

    setProcessingId(userId);
    try {
      const result = await userRoleApi.updateRole(userId, newRole as UserRole);
      if (isApiError(result)) {
        toast.error(result.error || "Failed to update role");
        return;
      }
      toast.success(`Role updated to ${newRole.replace(/_/g, " ")}`);
      setUpdateSuccess(true);
      setTimeout(() => setUpdateSuccess(false), 3000);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to update role");
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleStatus = async (userId: string, currentStatus: boolean) => {
    if (userId === currentUser?.id) {
      toast.error("You cannot deactivate your own account");
      return;
    }

    setProcessingId(userId);
    try {
      const result = await userRoleApi.toggleStatus(userId, !currentStatus);
      if (isApiError(result)) {
        toast.error(result.error || "Failed to update status");
        return;
      }
      toast.success(`User ${!currentStatus ? "activated" : "deactivated"}`);
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to update status");
    } finally {
      setProcessingId(null);
    }
  };

  const matchesStatusFilter = (owner: UserWithRoleProfile) => {
    if (statusFilter === "all") return true;
    const status = partnersByOwner[owner.user_id]?.subscription_status || null;
    if (statusFilter === "none") return !status;
    if (statusFilter === "trial") return status === "trial" || status === "trialing";
    return status === statusFilter;
  };

  const filteredOwners = owners.filter((owner) => {
    const search = searchTerm.toLowerCase();
    const name = `${owner.profiles?.first_name || ""} ${owner.profiles?.last_name || ""}`.toLowerCase();
    const email = (owner.profiles?.email || "").toLowerCase();
    return (
      (name.includes(search) || email.includes(search)) &&
      matchesStatusFilter(owner)
    );
  });

  const subscriptionStats = {
    total: owners.length,
    active: ownerPartners.filter((p) => p.subscription_status === "active").length,
    trial: ownerPartners.filter(
      (p) => p.subscription_status === "trial" || p.subscription_status === "trialing"
    ).length,
    expired: ownerPartners.filter(
      (p) => p.subscription_status === "expired" || p.subscription_status === "cancelled"
    ).length,
    none: owners.filter((o) => !partnersByOwner[o.user_id]?.subscription_status).length,
  };

  const manageableRoles = currentUser?.role
    ? roleApi.getManageableRoles(currentUser.role as UserRole)
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Restaurant Owners</CardTitle>
        <CardDescription>
          Monitor and control restaurant owners, their restaurants,
          subscriptions, and account access
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <UserSearchInput searchTerm={searchTerm} onSearchChange={setSearchTerm} />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="trial">Trial</SelectItem>
              <SelectItem value="expired">Expired / Cancelled</SelectItem>
              <SelectItem value="none">No subscription</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <Badge variant="outline">Total: {subscriptionStats.total}</Badge>
          <Badge className="bg-green-500">Active: {subscriptionStats.active}</Badge>
          <Badge className="bg-blue-500">Trial: {subscriptionStats.trial}</Badge>
          <Badge variant="destructive">Expired/Cancelled: {subscriptionStats.expired}</Badge>
          <Badge variant="secondary">No subscription: {subscriptionStats.none}</Badge>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>
              Failed to load restaurant owners:{" "}
              {error instanceof Error ? error.message : "Unknown error"}
            </AlertDescription>
          </Alert>
        )}

        {updateSuccess && (
          <Alert>
            <AlertDescription>Owner updated successfully</AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <div className="border rounded-md overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[150px]">Name</TableHead>
                  <TableHead className="min-w-[200px]">Email</TableHead>
                  <TableHead className="min-w-[120px]">Role</TableHead>
                  <TableHead className="hidden lg:table-cell min-w-[120px]">
                    Join Date
                  </TableHead>
                  <TableHead className="min-w-[180px]">Restaurants</TableHead>
                  <TableHead className="min-w-[200px]">Subscription</TableHead>
                  <TableHead className="text-right min-w-[180px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOwners.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center">
                      No restaurant owners found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredOwners.map((owner) => {
                    const partner = partnersByOwner[owner.user_id] || null;
                    const plan = partner?.subscription_plans || null;
                    const endDate =
                      partner?.subscription_end_date || partner?.trial_end_date || null;
                    return (
                      <UserTableRow
                        key={owner.id}
                        user={owner}
                        currentUserRole={currentUser?.role || undefined}
                        manageableRoles={manageableRoles}
                        getRoleBadgeStyles={getRoleBadgeStyles}
                        onRoleChange={handleRoleChange}
                        onToggleStatus={handleToggleStatus}
                        onViewDetails={() => undefined}
                        isProcessing={processingId === owner.id}
                        extraCell={
                          <>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {(restaurantsByOwner[owner.user_id] || []).length === 0 ? (
                                  <span className="text-xs text-muted-foreground">
                                    No restaurants
                                  </span>
                                ) : (
                                  restaurantsByOwner[owner.user_id].map((r) => (
                                    <Badge key={r.id} variant="outline" className="gap-1">
                                      <Store className="h-3 w-3" aria-hidden="true" />
                                      {r.name}
                                    </Badge>
                                  ))
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              {partner ? (
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    {getSubscriptionStatusBadge(partner.subscription_status)}
                                    <span className="text-sm font-medium">
                                      {plan?.name || "No plan"}
                                    </span>
                                  </div>
                                  {plan && (
                                    <div className="text-xs text-muted-foreground">
                                      ${plan.price_monthly}/mo
                                    </div>
                                  )}
                                  <div className="text-xs text-muted-foreground">
                                    {endDate
                                      ? `${
                                          partner.subscription_end_date ? "Renews" : "Trial ends"
                                        } ${new Date(endDate).toLocaleDateString()}`
                                      : "No end date"}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  No subscription
                                </span>
                              )}
                            </TableCell>
                          </>
                        }
                        extraActions={
                          canManageSubscriptions(currentUser?.role) ? (
                            <Button
                              variant="outline"
                              size="sm"
                              title="Monitor and control subscription"
                              onClick={() => setSubscriptionOwner(owner)}
                            >
                              <CreditCard className="h-4 w-4 mr-1" aria-hidden="true" />
                              Subscription
                            </Button>
                          ) : undefined
                        }
                      />
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>

      {subscriptionOwner && (
        <OwnerSubscriptionDialog
          owner={subscriptionOwner}
          partner={partnersByOwner[subscriptionOwner.user_id] || null}
          plans={activePlans}
          open={!!subscriptionOwner}
          onOpenChange={(open) => {
            if (!open) setSubscriptionOwner(null);
          }}
          onChanged={() => refetchPartners()}
        />
      )}
    </Card>
  );
}
