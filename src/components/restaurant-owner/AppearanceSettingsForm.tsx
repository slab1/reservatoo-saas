import React, { useEffect, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeSettings, Json } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, RotateCcw, AlertCircle, Eye, Palette } from "lucide-react";
import { useRestaurantSettingsForm } from "@/hooks/use-restaurant-settings";
import { hexToHsl } from "@/lib/utils";

interface AppearanceSettingsFormProps {
  restaurantId: string;
  onDirtyChange?: (isDirty: boolean) => void;
  onThemePreview?: (theme: ThemeSettings) => void;
}

const DEFAULT_THEME: ThemeSettings = {
  primaryColor: "#3b82f6",
  accentColor: "#10b981",
  fontFamily: "Inter",
  borderRadius: "0.5rem",
};

function isValidHex(c: string) {
  return /^#([0-9A-F]{3}){1,2}$/i.test(c);
}

function validate(theme: ThemeSettings) {
  const e: Record<string, string> = {};
  if (!isValidHex(theme.primaryColor)) e.primaryColor = "Enter a valid hex color e.g. #3b82f6";
  if (!isValidHex(theme.accentColor)) e.accentColor = "Enter a valid hex color e.g. #10b981";
  return e;
}

function AppearanceLivePreview({ theme, restaurantName = "Bella Vista" }: { theme: ThemeSettings; restaurantName?: string }) {
  // This preview is tied to ThemeProvider logic: we mimic what useRestaurantTheme does
  // by applying --primary/--accent as HSL via hexToHsl, and fontFamily/radius inline.
  // It renders a faithful mini restaurant card, not a fake disconnected div.
  return (
    <div className="rounded-xl border bg-background p-4 sm:p-5 shadow-sm w-full max-w-full overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Palette className="h-4 w-4 text-muted-foreground shrink-0" />
        <h4 className="text-sm font-medium">Live Preview — tied to ThemeProvider</h4>
        <span className="ml-auto text-xs text-muted-foreground whitespace-nowrap">Updates as you type</span>
      </div>
      {/* Preview container uses theme variables — responsive 100% width, prevents overflow on mobile */}
      <div
        className="rounded-xl border bg-card p-4 sm:p-5 shadow-sm space-y-4 transition-colors w-full max-w-full overflow-hidden"
        style={{
          fontFamily: theme.fontFamily,
          borderRadius: theme.borderRadius,
          // expose as CSS vars like ThemeProvider does for downstream components
          // @ts-expect-error css var
          "--preview-primary": hexToHsl(theme.primaryColor),
          "--preview-accent": hexToHsl(theme.accentColor),
        } as React.CSSProperties}
      >
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ backgroundColor: theme.primaryColor }}>
            BV
          </div>
          <div>
            <div className="font-bold leading-tight" style={{ fontFamily: theme.fontFamily }}>
              {restaurantName}
            </div>
            <div className="text-xs text-muted-foreground">Contemporary Italian · $$$</div>
          </div>
          <span className="ml-auto inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white" style={{ backgroundColor: theme.accentColor }}>
            Open
          </span>
        </div>

        <div className="space-y-2">
          <div className="h-3 w-3/4 rounded bg-muted" />
          <div className="h-3 w-1/2 rounded bg-muted" />
        </div>

        <div className="flex gap-2">
          <button
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors"
            style={{ backgroundColor: theme.primaryColor, borderRadius: theme.borderRadius }}
          >
            Book a Table
          </button>
          <button
            className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium border bg-background shadow-sm"
            style={{ borderRadius: theme.borderRadius, borderColor: theme.accentColor, color: theme.accentColor }}
          >
            View Menu
          </button>
        </div>

        <div className="rounded-lg bg-muted/40 p-3 border" style={{ borderRadius: theme.borderRadius }}>
          <div className="text-xs font-medium mb-1">Theme tokens</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-muted-foreground">Primary</span>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="h-3 w-3 rounded-full border" style={{ backgroundColor: theme.primaryColor }} />
                <span className="font-mono">{theme.primaryColor}</span>
              </div>
            </div>
            <div>
              <span className="text-muted-foreground">Radius</span>
              <div className="font-mono mt-1">{theme.borderRadius}</div>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Preview uses the same CSS variables as <code className="font-mono bg-muted px-1 py-0.5 rounded">useRestaurantTheme</code> — saving applies it site-wide.</p>
    </div>
  );
}

export function AppearanceSettingsForm({ restaurantId, onDirtyChange, onThemePreview }: AppearanceSettingsFormProps) {
  const { formData: theme, setFormData: setTheme, isDirty, isLoading, isPending, reset, save } =
    useRestaurantSettingsForm<ThemeSettings>({
      restaurantId,
      queryKey: "appearance-settings",
      table: "restaurant_appearance_settings",
      defaultValues: DEFAULT_THEME,
      fromRow: (row) => {
        const t = (row?.theme as unknown as Partial<ThemeSettings>) ?? {};
        return { ...DEFAULT_THEME, ...t };
      },
      toPayload: (t) => ({ theme: t as unknown as Json }),
      successMessage: "Appearance settings updated successfully",
      invalidateKeys: [
        ["restaurant-appearance", restaurantId],
        ["appearance-settings", restaurantId],
      ],
    });

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // live tie to parent ThemeProvider preview
  useEffect(() => {
    onThemePreview?.(theme);
  }, [theme, onThemePreview]);

  const errors = useMemo(() => validate(theme), [theme]);
  const hasErrors = Object.keys(errors).length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (hasErrors) return;
    save();
  };

  const handleReset = () => {
    setTheme(DEFAULT_THEME);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8 min-h-[280px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading appearance settings" />
      </div>
    );
  }

  return (
    <Card className="bg-background rounded-xl shadow-sm border w-full max-w-full overflow-hidden">
      <CardHeader className="pb-4 p-4 sm:p-6 sm:pb-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <CardTitle className="text-lg sm:text-xl">Appearance Settings</CardTitle>
            <CardDescription>Customize the look and feel of your restaurant pages</CardDescription>
          </div>
          {isDirty ? (
            <span className="inline-flex shrink-0 self-start items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 border border-amber-200">
              <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" aria-hidden />
              Unsaved changes
            </span>
          ) : (
            <span className="inline-flex shrink-0 self-start items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
              Synced
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2 min-w-0">
              <Label htmlFor="primaryColor">Primary Color</Label>
              <div className="flex gap-2 min-w-0">
                <Input
                  id="primaryColor"
                  type="color"
                  className="w-12 h-11 p-1 rounded-md shrink-0 min-h-[44px] min-w-[44px]"
                  value={theme.primaryColor}
                  onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })}
                  aria-label="Primary color picker"
                />
                <Input
                  type="text"
                  value={theme.primaryColor}
                  onChange={(e) => setTheme({ ...theme, primaryColor: e.target.value })}
                  placeholder="#3b82f6"
                  aria-invalid={!!errors.primaryColor}
                  aria-describedby={errors.primaryColor ? "err-primary" : undefined}
                  className={`min-h-[44px] flex-1 min-w-0 ${errors.primaryColor ? "border-destructive font-mono" : "font-mono"}`}
                />
              </div>
              {errors.primaryColor ? (
                <p id="err-primary" className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> {errors.primaryColor}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">Used for primary buttons and highlights.</p>
              )}
            </div>

            <div className="space-y-2 min-w-0">
              <Label htmlFor="accentColor">Accent Color</Label>
              <div className="flex gap-2 min-w-0">
                <Input
                  id="accentColor"
                  type="color"
                  className="w-12 h-11 p-1 rounded-md shrink-0 min-h-[44px] min-w-[44px]"
                  value={theme.accentColor}
                  onChange={(e) => setTheme({ ...theme, accentColor: e.target.value })}
                  aria-label="Accent color picker"
                />
                <Input
                  type="text"
                  value={theme.accentColor}
                  onChange={(e) => setTheme({ ...theme, accentColor: e.target.value })}
                  placeholder="#10b981"
                  aria-invalid={!!errors.accentColor}
                  aria-describedby={errors.accentColor ? "err-accent" : undefined}
                  className={`min-h-[44px] flex-1 min-w-0 ${errors.accentColor ? "border-destructive font-mono" : "font-mono"}`}
                />
              </div>
              {errors.accentColor ? (
                <p id="err-accent" className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> {errors.accentColor}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">Used for badges and secondary accents.</p>
              )}
            </div>

            <div className="space-y-2 min-w-0">
              <Label htmlFor="fontFamily">Font Family</Label>
              <Select value={theme.fontFamily} onValueChange={(v) => setTheme({ ...theme, fontFamily: v })}>
                <SelectTrigger id="fontFamily" className="min-h-[44px]">
                  <SelectValue placeholder="Select font" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Inter">Inter (Default)</SelectItem>
                  <SelectItem value="Roboto">Roboto</SelectItem>
                  <SelectItem value="Open Sans">Open Sans</SelectItem>
                  <SelectItem value="Lato">Lato</SelectItem>
                  <SelectItem value="Montserrat">Montserrat</SelectItem>
                  <SelectItem value="Poppins">Poppins</SelectItem>
                  <SelectItem value="Playfair Display">Playfair Display</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Applied via ThemeProvider to booking pages.</p>
            </div>

            <div className="space-y-2 min-w-0">
              <Label htmlFor="borderRadius">Border Radius</Label>
              <Select value={theme.borderRadius} onValueChange={(v) => setTheme({ ...theme, borderRadius: v })}>
                <SelectTrigger id="borderRadius" className="min-h-[44px]">
                  <SelectValue placeholder="Select radius" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">None (Sharp)</SelectItem>
                  <SelectItem value="0.25rem">Small</SelectItem>
                  <SelectItem value="0.5rem">Medium (Default)</SelectItem>
                  <SelectItem value="0.75rem">Large</SelectItem>
                  <SelectItem value="1rem">Full (Rounded)</SelectItem>
                  <SelectItem value="1.5rem">Extra Large</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Mapped to <code className="font-mono bg-muted px-1 rounded">--radius</code> in ThemeProvider.</p>
            </div>
          </div>

          {/* Live preview tied to ThemeProvider */}
          <AppearanceLivePreview theme={theme} />

          <div className="sticky bottom-0 -mx-4 sm:-mx-6 -mb-4 sm:-mb-6 mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-t bg-background/95 px-4 sm:px-6 py-3 sm:py-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 rounded-b-xl">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Eye className="h-4 w-4 shrink-0" />
              <span className="text-xs sm:text-sm">{isDirty ? "Previewing unsaved theme — save to apply site-wide" : "Theme is live via ThemeProvider"}</span>
              {hasErrors && <span className="text-destructive inline-flex items-center gap-1 text-xs"><AlertCircle className="h-3 w-3" /> Fix colors before saving</span>}
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <Button type="button" variant="outline" onClick={handleReset} disabled={isPending} className="gap-2 min-h-[44px] w-full sm:w-auto">
                <RotateCcw className="h-4 w-4" />
                Reset to Default
              </Button>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button type="button" variant="outline" onClick={reset} disabled={!isDirty || isPending} className="flex-1 sm:flex-none min-h-[44px]">
                  Discard
                </Button>
                <Button type="submit" disabled={isPending || !isDirty || hasErrors} className="flex-1 sm:flex-none sm:min-w-[140px] min-h-[44px]">
                  {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
