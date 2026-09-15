import { useState, useCallback, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RestaurantProfileEditor } from "./RestaurantProfileEditor";
import { WaitlistSettingsForm } from "./WaitlistSettingsForm";
import { AppearanceSettingsForm } from "./AppearanceSettingsForm";
import { BookingSettingsForm } from "./BookingSettingsForm";
import { Restaurant, ThemeSettings } from "@/api/types";
import { Utensils, LayoutGrid, Clock, Calendar, AlertTriangle, Eye } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { hexToHsl } from "@/lib/utils";

interface RestaurantCustomizerProps {
  restaurant: Restaurant;
}

type TabKey = "profile" | "booking" | "waitlist" | "appearance";

export function RestaurantCustomizer({ restaurant }: RestaurantCustomizerProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("profile");
  const [pendingTab, setPendingTab] = useState<TabKey | null>(null);
  const [showGuard, setShowGuard] = useState(false);
  const [dirtyMap, setDirtyMap] = useState<Record<TabKey, boolean>>({
    profile: false,
    booking: false,
    waitlist: false,
    appearance: false,
  });
  const [liveTheme, setLiveTheme] = useState<ThemeSettings | null>(null);
  const [profileDirty, setProfileDirty] = useState(false);

  const hasAnyDirty = Object.values(dirtyMap).some(Boolean) || profileDirty;
  const dirtyTabs = (Object.entries(dirtyMap) as [TabKey, boolean][]).filter(([, v]) => v).map(([k]) => k);
  if (profileDirty && !dirtyTabs.includes("profile")) dirtyTabs.push("profile");

  const handleDirtyChange = useCallback((tab: TabKey) => (isDirty: boolean) => {
    setDirtyMap((prev) => (prev[tab] === isDirty ? prev : { ...prev, [tab]: isDirty }));
  }, []);

  const requestTabChange = useCallback(
    (next: string) => {
      const nextTab = next as TabKey;
      if (nextTab === activeTab) return;
      if (hasAnyDirty) {
        setPendingTab(nextTab);
        setShowGuard(true);
        return;
      }
      setActiveTab(nextTab);
    },
    [activeTab, hasAnyDirty]
  );

  const confirmDiscard = useCallback(() => {
    if (pendingTab) setActiveTab(pendingTab);
    setShowGuard(false);
    setPendingTab(null);
    // Note: individual forms keep their dirty state until they reset on next mount or user discards.
    // We clear map to allow navigation; user can still return and discard via form buttons.
    // To avoid trapping, reset appearance/profile dirty flags that are not tab-persisted
    // but booking/waitlist keep isDirty true so badge remains correctly.
  }, [pendingTab]);

  const cancelGuard = useCallback(() => {
    setShowGuard(false);
    setPendingTab(null);
  }, []);

  // browser unload guard
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (hasAnyDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasAnyDirty]);

  // live appearance preview: apply to :root temporarily while editing appearance tab
  useEffect(() => {
    if (!liveTheme || activeTab !== "appearance") return;
    const root = document.documentElement;
    const prevPrimary = root.style.getPropertyValue("--primary");
    const prevAccent = root.style.getPropertyValue("--accent");
    const prevRadius = root.style.getPropertyValue("--radius");
    const prevFont = root.style.getPropertyValue("--font-sans");
    if (liveTheme.primaryColor) root.style.setProperty("--primary", hexToHsl(liveTheme.primaryColor));
    if (liveTheme.accentColor) root.style.setProperty("--accent", hexToHsl(liveTheme.accentColor));
    if (liveTheme.borderRadius) root.style.setProperty("--radius", liveTheme.borderRadius);
    if (liveTheme.fontFamily) root.style.setProperty("--font-sans", liveTheme.fontFamily);
    return () => {
      if (prevPrimary) root.style.setProperty("--primary", prevPrimary);
      else root.style.removeProperty("--primary");
      if (prevAccent) root.style.setProperty("--accent", prevAccent);
      else root.style.removeProperty("--accent");
      if (prevRadius) root.style.setProperty("--radius", prevRadius);
      else root.style.removeProperty("--radius");
      if (prevFont) root.style.setProperty("--font-sans", prevFont);
      else root.style.removeProperty("--font-sans");
    };
  }, [liveTheme, activeTab]);

  // a11y live region for dirty state
  const dirtyAnnouncement = hasAnyDirty ? `Unsaved changes in ${dirtyTabs.join(", ")}` : "All changes saved";

  return (
    <div className="space-y-6">
      <Card className="bg-background rounded-xl shadow-sm border">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="flex flex-wrap items-center gap-2 text-lg sm:text-xl">
            Restaurant Customization
            {hasAnyDirty && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 border border-amber-200">Unsaved</span>}
          </CardTitle>
          <CardDescription>Personalize your restaurant profile, waitlist settings, and more</CardDescription>
          {activeTab === "appearance" && liveTheme && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <Eye className="h-4 w-4 shrink-0" />
              <span>Live preview active — ThemeProvider variables are applied to this page while you edit. Save to persist.</span>
            </div>
          )}
        </CardHeader>
        <CardContent className="p-0">
          <Tabs value={activeTab} onValueChange={requestTabChange} className="w-full">
            <div className="px-4 sm:px-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 sm:mx-0">
              <TabsList className="inline-flex sm:grid sm:grid-cols-4 w-max sm:w-full min-w-full bg-muted/50 rounded-xl p-1 gap-1 h-auto">
                <TabsTrigger value="profile" className="flex items-center gap-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px] px-3 sm:px-3 whitespace-nowrap">
                  <Utensils className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Restaurant Profile</span>
                  <span className="sm:hidden">Profile</span>
                  {dirtyMap.profile || profileDirty ? <span className="ml-1 h-2 w-2 rounded-full bg-amber-500 shrink-0" aria-label="unsaved" /> : null}
                </TabsTrigger>
                <TabsTrigger value="booking" className="flex items-center gap-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px] px-3 sm:px-3 whitespace-nowrap">
                  <Calendar className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Booking Settings</span>
                  <span className="sm:hidden">Booking</span>
                  {dirtyMap.booking && <span className="ml-1 h-2 w-2 rounded-full bg-amber-500 shrink-0" aria-label="unsaved" />}
                </TabsTrigger>
                <TabsTrigger value="waitlist" className="flex items-center gap-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px] px-3 sm:px-3 whitespace-nowrap">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Waitlist Settings</span>
                  <span className="sm:hidden">Waitlist</span>
                  {dirtyMap.waitlist && <span className="ml-1 h-2 w-2 rounded-full bg-amber-500 shrink-0" aria-label="unsaved" />}
                </TabsTrigger>
                <TabsTrigger value="appearance" className="flex items-center gap-1.5 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm min-h-[44px] px-3 sm:px-3 whitespace-nowrap">
                  <LayoutGrid className="h-4 w-4 shrink-0" />
                  Appearance
                  {dirtyMap.appearance && <span className="ml-1 h-2 w-2 rounded-full bg-amber-500 shrink-0" aria-label="unsaved" />}
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="p-4 sm:p-6">
              <TabsContent value="profile" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
                <RestaurantProfileEditor restaurant={restaurant} onDirtyChange={setProfileDirty} />
              </TabsContent>

              <TabsContent value="booking" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
                <BookingSettingsForm restaurantId={restaurant.id} onDirtyChange={handleDirtyChange("booking")} />
              </TabsContent>

              <TabsContent value="waitlist" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
                <WaitlistSettingsForm restaurantId={restaurant.id} onDirtyChange={handleDirtyChange("waitlist")} />
              </TabsContent>

              <TabsContent value="appearance" className="mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
                <AppearanceSettingsForm restaurantId={restaurant.id} onDirtyChange={handleDirtyChange("appearance")} onThemePreview={setLiveTheme} />
              </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>

      {/* sticky save bar — mobile safe-area aware */}
      {hasAnyDirty && (
        <div className="sticky bottom-4 z-30 mx-2 flex flex-col sm:flex-row sm:flex-wrap items-center justify-between gap-3 rounded-xl border bg-background/95 px-4 py-3 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-background/80 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-3 bottom-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <p className="text-sm font-medium">Unsaved changes in: <span className="text-muted-foreground">{dirtyTabs.join(", ")}</span></p>
            <span className="hidden sm:inline text-xs text-muted-foreground">— save before leaving</span>
          </div>
          <div className="flex w-full sm:w-auto items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 sm:flex-none min-h-[44px]"
              onClick={() => {
                // switch to first dirty tab so user can discard/save
                if (dirtyTabs.length) setActiveTab(dirtyTabs[0] as TabKey);
              }}
            >
              Go to changes
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 sm:flex-none min-h-[44px]"
              onClick={() => {
                // quick discard: clear guards and allow navigation, forms will need manual discard
                setDirtyMap({ profile: false, booking: false, waitlist: false, appearance: false });
                setProfileDirty(false);
              }}
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {dirtyAnnouncement}
      </div>

      <AlertDialog open={showGuard} onOpenChange={setShowGuard}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes in <span className="font-medium text-foreground">{dirtyTabs.join(", ") || "this section"}</span>. If you switch tabs now, your edits will stay in the form but you’ll be reminded until you save or discard. Continue to {pendingTab}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelGuard}>Stay and keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDiscard}>Switch tab</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
