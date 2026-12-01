import { useState, useEffect, lazy, Suspense, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { contactApi } from '@/api/contact';
import { ContactInbox } from '@/components/admin/ContactInbox';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { RestaurantsTable } from "@/components/admin/RestaurantsTable";
import { LocationsTable } from "@/components/admin/LocationsTable";
import { UsersTable } from "@/components/admin/UsersTable";
import { OwnersTable } from "@/components/admin/owners";
import { ReservationsTable } from "@/components/admin/ReservationsTable";
import { AuditLogsTable } from "@/components/admin/AuditLogsTable";
import { SystemHealthDashboard } from "@/components/admin/SystemHealthDashboard";
import { DemoPaymentForm } from '@/components/admin/DemoPaymentForm';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { SystemStatusIndicator } from '@/components/common/SystemStatusIndicator';
import { useAuth } from '@/hooks/use-auth';
import { AdvancedAnalyticsDashboard } from '@/components/analytics/AdvancedAnalyticsDashboard';
import { BusinessAnalyticsDashboard } from '@/components/analytics/BusinessAnalyticsDashboard';
import { StatsCards } from '@/components/admin/dashboard/StatsCards';
import { RealTimeMetrics } from '@/components/analytics/RealTimeMetrics';
import { ReservationsTab } from '@/components/restaurant-owner/ReservationsTab';
import { ReviewsList } from '@/components/reviews/ReviewsList';
import { SystemHealthSummary } from '@/components/admin/dashboard/SystemHealthSummary';
import { Button } from '@/components/ui/button';
import { SystemConfig } from '@/components/admin/SystemConfig';
import { TestingPanel } from '@/components/admin/TestingPanel';
import { SubscriptionPlansTable } from '@/components/admin/SubscriptionPlansTable';
import { DatabaseManager } from '@/components/admin/database/DatabaseManager';
import { DeveloperSettings } from '@/components/admin/DeveloperSettings';
import { LoyaltyManagement } from '@/components/admin/LoyaltyManagement';
import { GlobalErrorBoundary } from '@/components/ErrorBoundary/GlobalErrorBoundary';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { restaurantApi } from '@/api/restaurant';
import { reload } from '@/utils/browser';
import {
  canManageUsers as canManageUsersRole,
  canManageOwners as canManageOwnersRole,
  canManageStaff as canManageStaffRole,
  isRestaurantOwnerRole,
  canManageMessages as canManageMessagesRole,
  canCreateDemoPayments as canCreateDemoPaymentsRole,
  canManageDatabase as canManageDatabaseRole,
} from '@/lib/permissions';
import { MessageSquare, Star, SearchX } from 'lucide-react';
import { ConfirmationProvider } from '@/hooks/use-confirmation';

// Lazy load components to prevent circular dependencies and module fetch issues
const StaffDashboard = lazy(() => import('@/pages/StaffDashboard'));
const RestaurantOwner = lazy(() => import('@/pages/RestaurantOwner'));
const MarketingHub = lazy(() => import('@/pages/MarketingHub'));

const ALLOWED_TABS = [
  'overview',
  'analytics',
  'business-intelligence',
  'restaurants',
  'reservations',
  'messages',
  'users',
  'owners',
  'staff',
  'restaurant-owner',
  'reviews',
  'marketing',
  'loyalty',
  'locations',
  'demo-payments',
  'database',
  'health',
  'audit-logs',
  'system-config',
  'developer',
  'subscriptions',
  'testing-panel',
] as const;

type AdminTab = typeof ALLOWED_TABS[number];

function TabLoadingState() {
  return (
    <div className="flex items-center justify-center p-12 min-h-[320px]" role="status" aria-live="polite" aria-label="Loading">
      <div className="flex flex-col items-center gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-muted border-t-primary" />
        <p className="text-sm text-muted-foreground">Loading content…</p>
      </div>
    </div>
  );
}

function TabEmptyState({ title, description, actionLabel, onAction }: { title: string; description: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <Card className="rounded-xl shadow-sm border bg-card">
      <CardContent className="p-12 text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
          <SearchX className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
        </div>
        <h3 className="text-lg font-semibold tracking-tight mb-2">{title}</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">{description}</p>
        {actionLabel && onAction && (
          <Button onClick={onAction} variant="outline" className="rounded-xl">
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function AdminReviewsPanel() {
  const [restaurants, setRestaurants] = useState<{ id: string; name: string }[]>([]);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await restaurantApi.getAll(100, 0);
      setRestaurants(data.map(r => ({ id: r.id, name: r.name })));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load restaurants');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRestaurants(); }, [loadRestaurants]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full max-w-sm" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="rounded-xl shadow-sm border-destructive/20 bg-card">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2">
            <MessageSquare className="h-5 w-5" /> Unable to load restaurants
          </CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={loadRestaurants} variant="outline" className="rounded-xl">Retry</Button>
        </CardContent>
      </Card>
    );
  }

  if (restaurants.length === 0) {
    return (
      <TabEmptyState
        title="No restaurants available"
        description="Create a restaurant first to moderate reviews. Reviews are scoped per restaurant for accurate moderation."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card className="rounded-xl shadow-sm bg-card border">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />
            Review Moderation
          </CardTitle>
          <CardDescription>Select a restaurant to view and moderate its reviews. Platform-wide review management is scoped to keep context accurate.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
          <div className="w-full sm:max-w-sm space-y-2">
            <Label htmlFor="restaurant-select">Restaurant</Label>
            <Select value={selectedId ?? ""} onValueChange={(v) => setSelectedId(v || undefined)}>
              <SelectTrigger id="restaurant-select" className="bg-background rounded-xl">
                <SelectValue placeholder="Choose a restaurant…" />
              </SelectTrigger>
              <SelectContent>
                {restaurants.map((r) => (
                  <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedId && (
            <Button variant="ghost" onClick={() => setSelectedId(undefined)} className="rounded-xl">
              Clear selection
            </Button>
          )}
        </CardContent>
      </Card>

      {selectedId ? (
        <ReviewsList restaurantId={selectedId} showStats={true} />
      ) : (
        <Card className="rounded-xl shadow-sm bg-muted/30 border-dashed">
          <CardContent className="p-12 text-center">
            <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto mb-3" aria-hidden="true" />
            <h3 className="font-semibold mb-1">Select a restaurant to view reviews</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              No restaurant selected. Choose one above to see ratings, distribution, and individual reviews with moderation actions.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function TabErrorFallback({ onReset, tab }: { onReset: () => void; tab: string }) {
  return (
    <Card className="rounded-xl shadow-sm border-destructive/20 bg-card">
      <CardHeader>
        <CardTitle>Something went wrong in {tab}</CardTitle>
        <CardDescription>This section encountered an unexpected error. You can retry without losing your place.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={onReset} variant="outline" className="rounded-xl">Try again</Button>
      </CardContent>
    </Card>
  );
}

export default function Admin() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const initialTab: AdminTab = tabParam && (ALLOWED_TABS as readonly string[]).includes(tabParam) ? (tabParam as AdminTab) : 'overview';
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  // Sync URL -> state when back/forward or direct link
  useEffect(() => {
    if (tabParam && (ALLOWED_TABS as readonly string[]).includes(tabParam) && tabParam !== activeTab) {
      setActiveTab(tabParam as AdminTab);
    } else if (!tabParam && activeTab !== 'overview') {
      // No param means overview, but don't force if user hasn't navigated via URL? Keep overview as default without param.
      // We keep state as is to avoid flicker; URL will be updated on next tab change.
    }
  }, [tabParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTabChange = useCallback((tab: string) => {
    const next = (ALLOWED_TABS as readonly string[]).includes(tab) ? (tab as AdminTab) : 'overview';
    setActiveTab(next);
    const newParams = new URLSearchParams(searchParams);
    if (next === 'overview') {
      newParams.delete('tab');
    } else {
      newParams.set('tab', next);
    }
    setSearchParams(newParams, { replace: true });
  }, [searchParams, setSearchParams]);

  // Also sync when tabParam changes externally (deep link) – ensure activeTab matches
  useEffect(() => {
    const t = searchParams.get('tab');
    if (t && (ALLOWED_TABS as readonly string[]).includes(t)) {
      if (t !== activeTab) setActiveTab(t as AdminTab);
    }
  }, [searchParams, activeTab]);

  // Permission checks (centralized in src/lib/permissions.ts)
  const canManageUsers = canManageUsersRole(user?.role);
  const canManageOwners = canManageOwnersRole(user?.role);
  const canCreateDemoPayments = canCreateDemoPaymentsRole(user?.role);
  const canManageDatabase = canManageDatabaseRole(user?.role);
  const canManageStaff = canManageStaffRole(user?.role);
  const isRestaurantOwner = isRestaurantOwnerRole(user?.role);
  const canManageMessages = canManageMessagesRole(user?.role);

  const { data: unreadMessages } = useQuery({
    queryKey: ['contact-unread-count'],
    queryFn: () => contactApi.getUnreadCount(),
    enabled: !!user && canManageMessages,
    staleTime: 60_000,
  });


  const renderTabContent = () => {
    const content = (() => {
      switch (activeTab) {
        case 'overview':
          return (
            <div className="space-y-8 animate-in fade-in duration-500">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 px-1">
                <div className="space-y-1">
                  <h2 className="text-3xl font-extrabold tracking-tight text-foreground">Platform Intelligence</h2>
                  <p className="text-muted-foreground max-w-2xl">
                    Analyze performance, monitor system health, and manage your global restaurant network from a centralized command center.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground uppercase tracking-widest bg-muted px-3 py-2 rounded-xl border">
                  <div className="h-2 w-2 rounded-full bg-primary animate-pulse" aria-hidden="true" />
                  Live Data Feed
                </div>
              </div>

              <StatsCards />

              <div className="grid gap-8 grid-cols-1 xl:grid-cols-2">
                <SystemHealthSummary onViewFullReport={() => handleTabChange('health')} />

                <div className="space-y-8">
                  <RealTimeMetrics />
                </div>
              </div>
            </div>
          );

        case 'analytics':
          return <AdvancedAnalyticsDashboard />;

        case 'business-intelligence':
          return <BusinessAnalyticsDashboard />;

        case 'restaurants':
          return <RestaurantsTable />;

        case 'reservations':
          return <ReservationsTab />;

        case 'messages':
          return canManageMessages ? (
            <ContactInbox />
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to view messages</CardDescription>
              </CardHeader>
            </Card>
          );

        case 'users':
          return canManageUsers ? (
            <UsersTable />
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to manage users</CardDescription>
              </CardHeader>
            </Card>
          );

        case 'owners':
          return canManageOwners ? (
            <OwnersTable />
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to manage restaurant owners</CardDescription>
              </CardHeader>
            </Card>
          );

        case 'staff':
          return canManageStaff ? (
            <Suspense fallback={<TabLoadingState />}>
              <StaffDashboard />
            </Suspense>
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to manage staff</CardDescription>
              </CardHeader>
            </Card>
          );

          case 'restaurant-owner':
            return isRestaurantOwner ? (
              <Suspense fallback={<TabLoadingState />}>
                <RestaurantOwner />
              </Suspense>
            ) : (
              <Card className="rounded-xl shadow-sm">
                <CardHeader>
                  <CardTitle>Access Denied</CardTitle>
                  <CardDescription>You don&apos;t have permission to manage restaurant owners</CardDescription>
                </CardHeader>
              </Card>
            );
        case 'reviews':
          return <AdminReviewsPanel />;

        case 'marketing':
          return (
            <Suspense fallback={<TabLoadingState />}>
              <MarketingHub />
            </Suspense>
          );

        case 'loyalty':
          return <LoyaltyManagement />;

        case 'locations':
          return <LocationsTable />;

        case 'demo-payments':
          return canCreateDemoPayments ? (
            <DemoPaymentForm />
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to create demo payments</CardDescription>
              </CardHeader>
            </Card>
          );

        case 'database':
          return canManageDatabase ? (
            <DatabaseManager />
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to manage the database</CardDescription>
              </CardHeader>
            </Card>
          );

        case 'health':
          return <SystemHealthDashboard />;

        case 'audit-logs':
          return canManageDatabase ? <AuditLogsTable /> : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to view audit logs</CardDescription>
              </CardHeader>
            </Card>
          );

        case 'system-config':
          return (user?.role === 'superadmin' || user?.role === 'system_admin') ? (
            <SystemConfig />
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to manage system configuration</CardDescription>
              </CardHeader>
            </Card>
          );

        case 'developer':
          return (user?.role === 'superadmin' || user?.role === 'system_admin') ? (
            <DeveloperSettings />
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to access developer settings</CardDescription>
              </CardHeader>
            </Card>
          );

        case 'subscriptions':
          return (user?.role === 'superadmin' || user?.role === 'system_admin') ? (
            <SubscriptionPlansTable />
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to manage subscriptions</CardDescription>
              </CardHeader>
            </Card>
          );

        case 'testing-panel':
          return (user?.role === 'superadmin' || user?.role === 'system_admin') ? (
            <TestingPanel />
          ) : (
            <Card className="rounded-xl shadow-sm">
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don&apos;t have permission to access the testing panel</CardDescription>
              </CardHeader>
            </Card>
          );

        default:
          return (
            <TabEmptyState
              title="Select a section"
              description="Choose a section from the sidebar to get started. Your admin tools are grouped by Overview, Operations, Business, and Platform."
            />
          );
      }
    })();

    return (
      <GlobalErrorBoundary
        key={activeTab}
        level="component"
        resetKey={activeTab}
        fallback={<TabErrorFallback tab={activeTab} onReset={() => reload()} />}
      >
        <Suspense fallback={<TabLoadingState />}>
          {content}
        </Suspense>
      </GlobalErrorBoundary>
    );
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="rounded-xl shadow-sm">
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>Please log in to access the admin dashboard</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
      <ConfirmationProvider>
        <SidebarProvider key={user.id}>
          <div className="min-h-screen flex w-full bg-background">
            <AdminSidebar
              user={user}
              activeTab={activeTab}
              onTabChange={handleTabChange}
              canManageUsers={canManageUsers}
              canManageOwners={canManageOwners}
              canCreateDemoPayments={canCreateDemoPayments}
              canManageDatabase={canManageDatabase}
              canManageStaff={canManageStaff}
              isRestaurantOwner={isRestaurantOwner}
              unreadMessages={unreadMessages ?? 0}
            />
            <SidebarInset>
              <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4 sticky top-0 bg-background z-10">
                <SidebarTrigger className="-ml-1" aria-label="Toggle sidebar" />
                <Separator orientation="vertical" className="mr-2 h-4" />
                <div className="flex flex-1 items-center justify-between overflow-hidden">
                  <h1 className="text-lg md:text-xl font-bold truncate">Admin Dashboard</h1>
                  <SystemStatusIndicator />
                </div>
              </header>
              <div className="flex-1 overflow-x-hidden">
                <div className="container mx-auto py-6 md:py-10 px-4 max-w-7xl">
                  {renderTabContent()}
                </div>
            </div>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </ConfirmationProvider>
  );
}
