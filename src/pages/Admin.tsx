import { useState, useEffect, lazy, Suspense } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { RestaurantsTable } from "@/components/admin/RestaurantsTable";
import { LocationsTable } from "@/components/admin/LocationsTable";
import { UsersTable } from "@/components/admin/UsersTable";
import { ReservationsTable } from "@/components/admin/ReservationsTable";
import { AuditLogsTable } from "@/components/admin/AuditLogsTable";
import { SystemHealthDashboard } from "@/components/admin/SystemHealthDashboard";
import { DemoPaymentForm } from '@/components/admin/DemoPaymentForm';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useAuth } from '@/hooks/use-auth';
import { AdvancedAnalyticsDashboard } from '@/components/analytics/AdvancedAnalyticsDashboard';
import { BusinessAnalyticsDashboard } from '@/components/analytics/BusinessAnalyticsDashboard';
import { StatsCards } from '@/components/admin/dashboard/StatsCards';
import { RealTimeMetrics } from '@/components/analytics/RealTimeMetrics';
import { ReservationsTab } from '@/components/restaurant-owner/ReservationsTab';
import { ReviewsList } from '@/components/reviews/ReviewsList';
import { SystemHealthSummary } from '@/components/admin/dashboard/SystemHealthSummary';
import { ErrorHandler } from '@/utils/error-handling';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { SystemConfig } from '@/components/admin/SystemConfig';
import { TestingPanel } from '@/components/admin/TestingPanel';

// Lazy load components to prevent circular dependencies and module fetch issues
const StaffDashboard = lazy(() => import('@/pages/StaffDashboard'));
const RestaurantOwner = lazy(() => import('@/pages/RestaurantOwner'));
const MarketingHub = lazy(() => import('@/pages/MarketingHub'));

export default function Admin() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);

  // Permission checks
  const canManageUsers = user?.role === 'system_admin' || user?.role === 'superadmin';
  const canCreateDemoPayments = user?.role === 'system_admin' || user?.role === 'superadmin';
  const canManageDatabase = user?.role === 'system_admin' || user?.role === 'superadmin';
  const canManageStaff = user?.role === 'restaurant_manager' || user?.role === 'system_admin' || user?.role === 'superadmin';
  const isRestaurantOwner = user?.role === 'restaurant_owner' || user?.role === 'restaurant_manager' || user?.role === 'system_admin' || user?.role === 'superadmin';


  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-bold tracking-tight mb-2">Platform Overview</h2>
              <p className="text-muted-foreground">
                Comprehensive view of platform performance and activity
              </p>
            </div>
            
            <StatsCards />
            
            <div className="grid gap-6 md:grid-cols-2">
              <SystemHealthSummary onViewFullReport={() => setActiveTab('health')} />

              <Card>
                <CardHeader>
                  <CardTitle>Real-Time Activity</CardTitle>
                  <CardDescription>Live platform monitoring</CardDescription>
                </CardHeader>
                <CardContent className="h-[180px] flex items-center justify-center">
                  <RealTimeMetrics />
                </CardContent>
              </Card>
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

      case 'users':
        return canManageUsers ? (
          <UsersTable />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to manage users</CardDescription>
            </CardHeader>
          </Card>
        );

      case 'staff':
        return canManageStaff ? (
          <Suspense fallback={
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          }>
            <StaffDashboard />
          </Suspense>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to manage staff</CardDescription>
            </CardHeader>
          </Card>
        );

        case 'restaurant-owner':
          return isRestaurantOwner ? (
            <Suspense fallback={
              <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
              </div>
            }>
              <RestaurantOwner />
            </Suspense>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Access Denied</CardTitle>
                <CardDescription>You don't have permission to manage restaurant owners</CardDescription>
              </CardHeader>
            </Card>
          );
      case 'reviews':
        return <ReviewsList restaurantId={''} />;

      case 'marketing':
        return (
          <Suspense fallback={
            <div className="flex items-center justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          }>
            <MarketingHub />
          </Suspense>
        );
      case 'locations':
        return <LocationsTable />;

      case 'demo-payments':
        return canCreateDemoPayments ? (
          <DemoPaymentForm />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to create demo payments</CardDescription>
            </CardHeader>
          </Card>
        );

      case 'database':
        return canManageDatabase ? (
          <Card>
            <CardHeader>
              <CardTitle>Database Setup</CardTitle>
              <CardDescription>Initialize database with sample data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-muted-foreground">Database management tools have been removed for production.</div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to manage the database</CardDescription>
            </CardHeader>
          </Card>
        );

      case 'health':
        return <SystemHealthDashboard />;

      case 'audit-logs':
        return canManageDatabase ? <AuditLogsTable /> : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to view audit logs</CardDescription>
            </CardHeader>
          </Card>
        );

      case 'system-config':
        return (user?.role === 'superadmin' || user?.role === 'system_admin') ? (
          <SystemConfig />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to manage system configuration</CardDescription>
            </CardHeader>
          </Card>
        );

      case 'testing-panel':
        return (user?.role === 'superadmin' || user?.role === 'system_admin') ? (
          <TestingPanel />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>You don't have permission to access the testing panel</CardDescription>
            </CardHeader>
          </Card>
        );

      default:
        return (
          <Card>
            <CardHeader>
              <CardTitle>Welcome to Admin Dashboard</CardTitle>
              <CardDescription>Select a section from the sidebar to get started</CardDescription>
            </CardHeader>
          </Card>
        );
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>Please log in to access the admin dashboard</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <SidebarProvider key={user.id}>
      <div className="min-h-screen flex w-full">
        <AdminSidebar
          user={user}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          canManageUsers={canManageUsers}
          canCreateDemoPayments={canCreateDemoPayments}
          canManageDatabase={canManageDatabase}
          canManageStaff={canManageStaff}
          isRestaurantOwner={isRestaurantOwner}
        />
        <SidebarInset>
          <div className="container mx-auto py-10 px-4">
            <div className="max-w-7xl mx-auto">
              {loading ? (
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
              ) : (
                renderTabContent()
              )}
            </div>
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
