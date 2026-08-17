import React, { useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  getRestaurantFeatures,
  setFeatureOverride,
  clearFeatureOverride,
} from "@/services/feature-flags";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface RestaurantRow {
  id: string;
  name: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  core: "Core",
  operations: "Operations",
  money: "Money",
  growth: "Growth",
  intelligence: "Intelligence",
  developer: "Developer",
  enterprise: "Enterprise",
};

/**
 * Superadmin/system_admin-only: force a feature on or off for a single
 * restaurant regardless of its plan. "Plan default" clears the override and
 * the feature follows the plan (see plan_features seeding by plan_key).
 */
export function FeatureManager() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [restaurantId, setRestaurantId] = React.useState<string>("");

  // Restaurants available for feature management.
  const { data: restaurants = [], isLoading: restaurantsLoading } = useQuery({
    queryKey: ["feature-manager-restaurants"],
    queryFn: async (): Promise<RestaurantRow[]> => {
      const { data, error } = await supabase
        .from("restaurants")
        .select("id, name")
        .order("name");
      if (error) throw error;
      return (data ?? []) as RestaurantRow[];
    },
  });

  const activeRestaurantId = restaurantId || restaurants[0]?.id || "";

  // Effective feature state for the selected restaurant (plan + overrides).
  const { data: features, isLoading: featuresLoading } = useQuery({
    queryKey: ["restaurant-features", activeRestaurantId],
    queryFn: () => getRestaurantFeatures(activeRestaurantId),
    enabled: Boolean(activeRestaurantId),
  });

  // Static display catalog (matches subscription_features seed in
  // 20260817000014_feature_flags.sql).
  const CATALOG: Array<{ key: string; label: string; category: string }> = [
    { key: "reservations", label: "Reservations", category: "core" },
    { key: "menu_management", label: "Menu Management", category: "core" },
    { key: "multi_location", label: "Multi Location", category: "core" },
    { key: "contact_inbox", label: "Contact Inbox", category: "core" },
    { key: "review_replies", label: "Review Replies", category: "core" },
    { key: "waitlist", label: "Waitlist", category: "operations" },
    { key: "staff_management", label: "Staff Management", category: "operations" },
    { key: "special_events", label: "Special Events", category: "operations" },
    { key: "inventory", label: "Inventory", category: "operations" },
    { key: "floor_plan_manager", label: "Floor Plan Manager", category: "operations" },
    { key: "payments", label: "Payments", category: "money" },
    { key: "online_ordering", label: "Online Ordering", category: "money" },
    { key: "invoicing", label: "Invoicing", category: "money" },
    { key: "custom_branding", label: "Custom Branding", category: "growth" },
    { key: "marketing_tools", label: "Marketing Tools", category: "growth" },
    { key: "loyalty_program", label: "Loyalty Program", category: "growth" },
    { key: "advanced_analytics", label: "Advanced Analytics", category: "intelligence" },
    { key: "capacity_monitoring", label: "Capacity Monitoring", category: "intelligence" },
    { key: "performance_monitoring", label: "Performance Monitoring", category: "intelligence" },
    { key: "api_access", label: "API Access", category: "developer" },
    { key: "enterprise_tenancy", label: "Enterprise Tenancy", category: "enterprise" },
    { key: "regional_expansion", label: "Regional Expansion", category: "enterprise" },
    { key: "compliance_vault", label: "Compliance Vault", category: "enterprise" },
    { key: "security_monitoring", label: "Security Monitoring", category: "enterprise" },
  ];

  const byCategory = useMemo(() => {
    const map = new Map<string, typeof CATALOG>();
    for (const item of CATALOG) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyOverride = useMutation({
    mutationFn: ({ key, mode }: { key: string; mode: "force_on" | "force_off" | "default" }) => {
      if (mode === "default") return clearFeatureOverride(activeRestaurantId, key);
      return setFeatureOverride(activeRestaurantId, key, mode === "force_on");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-features", activeRestaurantId] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || "Failed to update feature override.",
        variant: "destructive",
      });
    },
  });

  const handleModeChange = (key: string, mode: "force_on" | "force_off" | "default") => {
    applyOverride.mutate({ key, mode });
  };

  const loading = restaurantsLoading || (Boolean(activeRestaurantId) && featuresLoading);

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5" />
          Feature Overrides
        </CardTitle>
        <CardDescription>
          Force a feature on or off for one restaurant, overriding its plan.
          "Plan default" restores the plan's built-in availability.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="text-sm font-medium w-40">Restaurant</label>
          <Select value={activeRestaurantId} onValueChange={setRestaurantId}>
            <SelectTrigger className="w-full sm:w-96">
              <SelectValue placeholder="Select restaurant..." />
            </SelectTrigger>
            <SelectContent>
              {restaurants.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <div className="space-y-6">
            {Array.from(byCategory.entries()).map(([category, items]) => (
              <div key={category}>
                <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                  {CATEGORY_LABELS[category] ?? category}
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Feature</TableHead>
                      <TableHead>Effective</TableHead>
                      <TableHead className="w-56">Override</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => {
                      const state = features?.[item.key];
                      const effectiveOn = state?.enabled ?? false;
                      const isOverride = state?.source === "override";
                      return (
                        <TableRow key={item.key}>
                          <TableCell className="font-medium">{item.label}</TableCell>
                          <TableCell>
                            <Badge
                              variant={effectiveOn ? "default" : "secondary"}
                              className={effectiveOn ? "bg-green-600" : ""}
                            >
                              {effectiveOn ? "On" : "Off"}
                            </Badge>
                            {isOverride && (
                              <Badge variant="outline" className="ml-2">
                                forced
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={isOverride ? (state?.enabled ? "force_on" : "force_off") : "default"}
                              onValueChange={(v) =>
                                handleModeChange(item.key, v as "force_on" | "force_off" | "default")
                              }
                            >
                              <SelectTrigger className="h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="default">Plan default</SelectItem>
                                <SelectItem value="force_on">Force on</SelectItem>
                                <SelectItem value="force_off">Force off</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center pt-2">
          {applyOverride.isPending && (
            <Button variant="ghost" size="sm" disabled>
              <Loader2 className="h-4 w-4 animate-spin" /> Saving...
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}