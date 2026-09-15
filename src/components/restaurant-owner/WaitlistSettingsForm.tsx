import React, { useEffect, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Loader2, AlertCircle, Info } from "lucide-react";
import { WaitlistSettings } from "@/api/types";
import { useRestaurantSettingsForm } from "@/hooks/use-restaurant-settings";

interface WaitlistSettingsFormProps {
  restaurantId: string;
  onDirtyChange?: (isDirty: boolean) => void;
}

type FormData = Partial<WaitlistSettings> & { max_party_size: number; notify_staff: boolean };

const DEFAULTS: FormData = {
  max_party_size: 10,
  notify_staff: true,
};

function validate(d: FormData) {
  const e: Record<string, string> = {};
  if (d.max_party_size < 1 || d.max_party_size > 100) e.max_party_size = "Must be 1–100 guests";
  return e;
}

export function WaitlistSettingsForm({ restaurantId, onDirtyChange }: WaitlistSettingsFormProps) {
  const { formData, setFormData, isDirty, isLoading, isPending, reset, save } = useRestaurantSettingsForm<FormData>({
    restaurantId,
    queryKey: "waitlist-settings",
    table: "restaurant_waitlist_settings",
    defaultValues: DEFAULTS,
    fromRow: (row) => ({
      max_party_size: (row?.max_party_size as number) ?? 10,
      notify_staff: (row?.notify_staff as boolean) ?? true,
    }),
    toPayload: (d) => ({
      max_party_size: d.max_party_size,
      notify_staff: d.notify_staff,
    }),
    successMessage: "Waitlist settings updated successfully",
  });

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const errors = useMemo(() => validate(formData), [formData]);
  const hasErrors = Object.keys(errors).length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasErrors) return;
    save();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8 min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading waitlist settings" />
      </div>
    );
  }

  return (
    <Card className="bg-background rounded-xl shadow-sm border">
      <CardHeader className="pb-4 p-4 sm:p-6 sm:pb-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <CardTitle className="text-lg sm:text-xl">Waitlist Settings</CardTitle>
            <CardDescription>Configure how your waitlist operates</CardDescription>
          </div>
          {isDirty && (
            <span className="inline-flex shrink-0 self-start items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 border border-amber-200">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" aria-hidden />
              Unsaved changes
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="space-y-4">
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="max_party_size_waitlist">Maximum Party Size</Label>
              <Input
                id="max_party_size_waitlist"
                type="number"
                value={formData.max_party_size}
                onChange={(e) => setFormData({ ...formData, max_party_size: parseInt(e.target.value) || 0 })}
                min={1}
                max={100}
                aria-invalid={!!errors.max_party_size}
                aria-describedby={errors.max_party_size ? "err-waitlist-max" : "hint-waitlist-sync"}
                className={`min-h-[44px] ${errors.max_party_size ? "border-destructive" : ""}`}
              />
              {errors.max_party_size ? (
                <p id="err-waitlist-max" className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> {errors.max_party_size}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">The maximum number of guests allowed in a single waitlist entry.</p>
              )}
              <div id="hint-waitlist-sync" className="flex gap-2 rounded-lg bg-muted/50 border border-border px-3 py-2">
                <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <span className="font-medium text-foreground">Sync note:</span> This should match <span className="font-medium">Booking Settings → Maximum Party Size</span>. Booking is the source of truth; aligning both prevents guests being waitlisted for a party size that cannot be booked. Update both if you change capacity.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between space-x-2 rounded-xl bg-muted/30 px-4 py-3 border min-h-[44px]">
              <div className="space-y-0.5 pr-2">
                <Label htmlFor="notify_staff">Staff Notifications</Label>
                <p className="text-xs text-muted-foreground">Receive notifications when a new guest joins the waitlist.</p>
              </div>
              <Switch
                id="notify_staff"
                checked={!!formData.notify_staff}
                onCheckedChange={(checked) => setFormData({ ...formData, notify_staff: checked })}
              />
            </div>
          </div>

          <div className="sticky bottom-0 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 mt-8 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-t bg-background/95 px-4 sm:px-6 py-3 sm:py-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 rounded-b-xl">
            <div className="text-sm text-muted-foreground">{isDirty ? "You have unsaved changes" : "All changes saved"}</div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button type="button" variant="outline" onClick={reset} disabled={!isDirty || isPending} className="flex-1 sm:flex-none min-h-[44px]">
                Discard
              </Button>
              <Button type="submit" disabled={isPending || !isDirty || hasErrors} className="flex-1 sm:flex-none sm:min-w-[140px] min-h-[44px]">
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Settings
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
