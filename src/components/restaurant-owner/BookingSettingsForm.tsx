import React, { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, AlertCircle, Info } from "lucide-react";
import { RestaurantSettings } from "@/api/types";
import { useRestaurantSettingsForm } from "@/hooks/use-restaurant-settings";

interface BookingSettingsFormProps {
  restaurantId: string;
  onDirtyChange?: (isDirty: boolean) => void;
}

// Ground truth (supabase/migrations/20260101000000_initial_schema.sql lines 4278-4291):
// public.restaurant_settings is WIDE with UNIQUE(restaurant_id) and columns
// booking_window_days, min_advance_booking_hours, max_party_size,
// default_seating_duration, auto_confirm_limit, require_deposit, deposit_amount,
// cancellation_policy. It has NO auto_confirm_bookings and (pre-migration) NO
// deposit_type. auto_confirm_bookings lives on public.restaurants (~line 4402).
// This form therefore writes restaurant_settings ONLY and handles
// restaurants.auto_confirm_bookings via a separate query/mutation below.
type BookingFormData = Omit<RestaurantSettings, "auto_confirm_bookings">;
const DEFAULTS: BookingFormData = {
  restaurant_id: "",
  booking_window_days: 30,
  min_advance_booking_hours: 2,
  max_party_size: 10,
  default_seating_duration: 90,
  auto_confirm_limit: undefined,
  require_deposit: false,
  deposit_amount: 0,
  deposit_type: "flat",
};

function validate(data: BookingFormData) {
  const e: Record<string, string> = {};
  if (data.booking_window_days < 1 || data.booking_window_days > 365) e.booking_window_days = "Must be 1–365 days";
  if (data.min_advance_booking_hours < 0 || data.min_advance_booking_hours > 168) e.min_advance_booking_hours = "Must be 0–168 hours";
  if (data.max_party_size < 1 || data.max_party_size > 100) e.max_party_size = "Must be 1–100 guests";
  if (data.default_seating_duration < 15 || data.default_seating_duration > 480) e.default_seating_duration = "Must be 15–480 minutes";
  if (data.default_seating_duration % 15 !== 0) e.default_seating_duration = "Should be in 15-minute increments";
  if (data.require_deposit) {
    if ((data.deposit_amount ?? 0) < 0) e.deposit_amount = "Must be ≥ 0";
    if (data.deposit_type === "percentage" && (data.deposit_amount ?? 0) > 100) e.deposit_amount = "Percentage cannot exceed 100";
  }
  return e;
}

export function BookingSettingsForm({ restaurantId, onDirtyChange }: BookingSettingsFormProps) {
  const queryClient = useQueryClient();
  const { formData, setFormData, isDirty, isLoading, isPending, reset, save, initialData } = useRestaurantSettingsForm<BookingFormData>({
    restaurantId,
    queryKey: "booking-settings",
    table: "restaurant_settings" as never,
    defaultValues: DEFAULTS,
    fromRow: (row) => ({
      booking_window_days: (row?.booking_window_days as number) ?? 30,
      min_advance_booking_hours: (row?.min_advance_booking_hours as number) ?? 2,
      max_party_size: (row?.max_party_size as number) ?? 10,
      default_seating_duration: (row?.default_seating_duration as number) ?? 90,
      auto_confirm_limit: (row?.auto_confirm_limit as number) ?? undefined,
      require_deposit: (row?.require_deposit as boolean) ?? false,
      deposit_amount: (row?.deposit_amount as number) ?? 0,
      deposit_type: (row?.deposit_type as BookingFormData["deposit_type"]) ?? "flat",
    }),
    toPayload: (d) => ({
      booking_window_days: d.booking_window_days,
      min_advance_booking_hours: d.min_advance_booking_hours,
      max_party_size: d.max_party_size,
      default_seating_duration: d.default_seating_duration,
      auto_confirm_limit: d.auto_confirm_limit,
      require_deposit: d.require_deposit,
      deposit_amount: d.deposit_amount,
      deposit_type: d.deposit_type,
    }),
    successMessage: "Booking settings updated successfully",
  });

  // Separate read/write for restaurants.auto_confirm_bookings (lives on
  // public.restaurants, NOT on restaurant_settings — see SQL ground truth).
  const { data: autoConfirmRow, isLoading: isLoadingAutoConfirm } = useQuery({
    queryKey: ["restaurant-auto-confirm", restaurantId],
    queryFn: async () => {
      const { data, error } = await (supabase as never as {
        from: (t: string) => {
          select: (c: string) => {
            eq: (col: string, v: string) => {
              maybeSingle: () => Promise<{ data: { auto_confirm_bookings: boolean | null } | null; error: Error | null }>;
            };
          };
        };
      }).from("restaurants").select("auto_confirm_bookings").eq("id", restaurantId).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!restaurantId,
  });

  const [autoConfirm, setAutoConfirm] = useState<boolean>(true);
  const [initialAutoConfirm, setInitialAutoConfirm] = useState<boolean>(true);

  useEffect(() => {
    if (autoConfirmRow !== undefined) {
      const v = autoConfirmRow?.auto_confirm_bookings ?? true;
      setAutoConfirm(v);
      setInitialAutoConfirm(v);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoConfirmRow?.auto_confirm_bookings]);

  const autoConfirmMutation = useMutation({
    mutationFn: async (value: boolean) => {
      const { error } = await (supabase as never as {
        from: (t: string) => {
          update: (p: unknown) => {
            eq: (col: string, v: string) => Promise<{ error: Error | null }>;
          };
        };
      }).from("restaurants").update({ auto_confirm_bookings: value } as never).eq("id", restaurantId);
      if (error) throw error;
    },
    onSuccess: (_data, value) => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-auto-confirm", restaurantId] });
      setInitialAutoConfirm(value);
      toast.success("Auto-confirm setting updated");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update auto-confirm: ${error.message}`);
    },
  });

  const autoConfirmDirty = autoConfirm !== initialAutoConfirm;
  const combinedDirty = isDirty || autoConfirmDirty;
  const combinedPending = isPending || autoConfirmMutation.isPending;
  const combinedLoading = isLoading || isLoadingAutoConfirm;

  // notify parent for unsaved guard
  useEffect(() => {
    onDirtyChange?.(combinedDirty);
  }, [combinedDirty, onDirtyChange]);

  const errors = useMemo(() => validate(formData), [formData]);
  const hasErrors = Object.keys(errors).length > 0;

  const handleReset = () => {
    reset();
    setAutoConfirm(initialAutoConfirm);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasErrors) return;
    if (isDirty) save();
    if (autoConfirmDirty) autoConfirmMutation.mutate(autoConfirm);
  };

  if (combinedLoading) {
    return (
      <div className="flex items-center justify-center p-8 min-h-[280px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading booking settings" />
      </div>
    );
  }

  return (
    <Card className="bg-background rounded-xl shadow-sm border">
      <CardHeader className="pb-4 p-4 sm:p-6 sm:pb-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">Booking Settings</CardTitle>
            <CardDescription>Configure how your reservation system handles bookings</CardDescription>
          </div>
          {combinedDirty && (
            <span className="inline-flex shrink-0 self-start items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 border border-amber-200">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" aria-hidden />
              Unsaved changes
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="booking_window_days">Booking Window (Days)</Label>
                <Input
                  id="booking_window_days"
                  type="number"
                  value={formData.booking_window_days}
                  onChange={(e) => setFormData({ ...formData, booking_window_days: parseInt(e.target.value) || 0 })}
                  min={1}
                  max={365}
                  aria-invalid={!!errors.booking_window_days}
                  aria-describedby={errors.booking_window_days ? "err-booking_window_days" : undefined}
                  className={`min-h-[44px] ${errors.booking_window_days ? "border-destructive" : ""}`}
                />
                {errors.booking_window_days ? (
                  <p id="err-booking_window_days" className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> {errors.booking_window_days}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">How many days in advance can customers book?</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="min_advance_booking_hours">Minimum Advance Booking (Hours)</Label>
                <Input
                  id="min_advance_booking_hours"
                  type="number"
                  value={formData.min_advance_booking_hours}
                  onChange={(e) => setFormData({ ...formData, min_advance_booking_hours: parseInt(e.target.value) || 0 })}
                  min={0}
                  max={168}
                  aria-invalid={!!errors.min_advance_booking_hours}
                  aria-describedby={errors.min_advance_booking_hours ? "err-min_advance" : undefined}
                  className={`min-h-[44px] ${errors.min_advance_booking_hours ? "border-destructive" : ""}`}
                />
                {errors.min_advance_booking_hours ? (
                  <p id="err-min_advance" className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> {errors.min_advance_booking_hours}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">Minimum time before reservation for a new booking.</p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="max_party_size_booking">Maximum Party Size</Label>
                <Input
                  id="max_party_size_booking"
                  type="number"
                  value={formData.max_party_size}
                  onChange={(e) => setFormData({ ...formData, max_party_size: parseInt(e.target.value) || 0 })}
                  min={1}
                  max={100}
                  aria-invalid={!!errors.max_party_size}
                  aria-describedby={errors.max_party_size ? "err-max_party" : "hint-max_party-sync"}
                  className={`min-h-[44px] ${errors.max_party_size ? "border-destructive" : ""}`}
                />
                {errors.max_party_size ? (
                  <p id="err-max_party" className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> {errors.max_party_size}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">Largest group size allowed for online bookings.</p>
                )}
                <div id="hint-max_party-sync" className="flex gap-2 rounded-lg bg-muted/50 border border-border px-3 py-2">
                  <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    <span className="font-medium text-foreground">Sync note:</span> This value is shared with waitlist capacity. Keep it aligned with <span className="font-medium">Waitlist Settings → Maximum Party Size</span> to avoid confusion at host stand. This form is the source of truth for bookings.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="default_seating_duration">Default Seating Duration (Minutes)</Label>
                <Select
                  value={String(formData.default_seating_duration)}
                  onValueChange={(v) => setFormData({ ...formData, default_seating_duration: parseInt(v) })}
                >
                  <SelectTrigger id="default_seating_duration" aria-invalid={!!errors.default_seating_duration} className="min-h-[44px]">
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    {[30, 45, 60, 90, 120, 150, 180, 240].map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {m} min {m === 90 ? "(Default)" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.default_seating_duration ? (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> {errors.default_seating_duration}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">How long is a table typically reserved for?</p>
                )}
                {/* keep numeric input as fallback for custom values */}
                <Input
                  type="number"
                  value={formData.default_seating_duration}
                  onChange={(e) => setFormData({ ...formData, default_seating_duration: parseInt(e.target.value) || 0 })}
                  min={15}
                  max={480}
                  step={15}
                  className="mt-1 min-h-[44px]"
                  aria-label="Custom seating duration minutes"
                />
              </div>

              <div className="flex items-center justify-between space-x-2 pt-2 rounded-xl bg-muted/30 px-4 py-3 border min-h-[44px]">
                <div className="space-y-0.5 pr-2">
                  <Label htmlFor="auto_confirm_bookings">Auto-confirm Bookings</Label>
                  <p className="text-xs text-muted-foreground">Automatically confirm new reservation requests.</p>
                </div>
                <Switch
                  id="auto_confirm_bookings"
                  checked={autoConfirm}
                  onCheckedChange={(checked) => setAutoConfirm(checked)}
                />
              </div>

              <div className="flex items-center justify-between space-x-2 rounded-xl bg-muted/30 px-4 py-3 border min-h-[44px]">
                <div className="space-y-0.5">
                  <Label htmlFor="require_deposit">Require Deposit</Label>
                  <p className="text-xs text-muted-foreground">Ask for a deposit to secure the booking.</p>
                </div>
                <Switch
                  id="require_deposit"
                  checked={!!formData.require_deposit}
                  onCheckedChange={(checked) => setFormData({ ...formData, require_deposit: checked })}
                />
              </div>
            </div>
          </div>

          {formData.require_deposit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 p-4 sm:p-4 bg-muted/50 rounded-xl border shadow-sm">
              <div className="grid gap-2 min-w-0">
                <Label htmlFor="deposit_amount">Deposit Amount</Label>
                <Input
                  id="deposit_amount"
                  type="number"
                  value={formData.deposit_amount}
                  onChange={(e) => setFormData({ ...formData, deposit_amount: parseFloat(e.target.value) || 0 })}
                  min={0}
                  step={formData.deposit_type === "percentage" ? 1 : 0.01}
                  aria-invalid={!!errors.deposit_amount}
                  className={`min-h-[44px] ${errors.deposit_amount ? "border-destructive" : ""}`}
                />
                {errors.deposit_amount && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> {errors.deposit_amount}
                  </p>
                )}
              </div>
              <div className="grid gap-2 min-w-0">
                <Label htmlFor="deposit_type">Deposit Type</Label>
                <Select
                  value={formData.deposit_type}
                  onValueChange={(value: "flat" | "percentage") => setFormData({ ...formData, deposit_type: value })}
                >
                  <SelectTrigger id="deposit_type" className="min-h-[44px]">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="flat">Flat Amount</SelectItem>
                    <SelectItem value="percentage">Percentage of total</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* sticky save bar — safe-area + keyboard aware, responsive stack */}
          <div className="sticky bottom-0 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 mt-8 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-t bg-background/95 px-4 sm:px-6 py-3 sm:py-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 rounded-b-xl">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {combinedDirty ? (
                <span className="text-sm text-muted-foreground">You have unsaved changes</span>
              ) : (
                <span className="text-sm text-muted-foreground">All changes saved</span>
              )}
              {hasErrors && combinedDirty && (
                <span className="inline-flex items-center gap-1 text-xs text-destructive">
                  <AlertCircle className="h-3 w-3" /> Fix errors before saving
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button type="button" variant="outline" onClick={handleReset} disabled={!combinedDirty || combinedPending} className="flex-1 sm:flex-none min-h-[44px]">
                Discard
              </Button>
              <Button type="submit" disabled={combinedPending || !combinedDirty || hasErrors} className="flex-1 sm:flex-none min-w-0 sm:min-w-[160px] min-h-[44px]">
                {combinedPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <span className="hidden sm:inline">Save Booking Settings</span>
                <span className="sm:hidden">Save</span>
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
