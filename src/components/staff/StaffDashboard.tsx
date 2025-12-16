import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { StaffProfile, StaffRole } from "@/api/types";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CalendarDays, Clock, TrendingUp, Users, AlertTriangle, UserCheck } from "lucide-react";

const PAGE_SIZE = 20;
async function fetchStaffMetrics(page: number, search: string, roleFilter: StaffRole | "all"): Promise<{
  staff: StaffProfile[];
  recentHires: StaffProfile[];
  upcomingSchedules: unknown[];
  performanceMetrics: unknown;
  totalCount: number;
}> {
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  let query = supabase
    .from("profiles")
    .select("id, first_name, last_name, staff_role, employment_status, hire_date, termination_date, created_at, updated_at, phone, email, role, address", { count: "exact" })
    .eq("role", "staff");
  if (roleFilter !== "all") query = query.eq("staff_role", roleFilter);
  if (search) query = query.ilike("first_name", `%${search}%`);
  const { data: staff, error, count } = await query.range(from, to);
  if (error) throw error;
  // Ensure all staff objects have the 'address' property (fallback to empty string if missing)
  const staffWithAddress = (staff || []).map((s) => ({
    ...(s ?? {}),
    address: s?.address ?? "",
  }));
  const recentHires = [...staffWithAddress]
    .filter((m) => m.hire_date)
    .sort((a, b) => new Date(b.hire_date || "").getTime() - new Date(a.hire_date || "").getTime())
    .slice(0, 5);
  return {
    staff: staffWithAddress as StaffProfile[],
    recentHires: recentHires as StaffProfile[],
    upcomingSchedules: [],
    performanceMetrics: {
      totalStaff: count || 0,
      activeStaff: staffWithAddress.filter(s => s.employment_status === 'active').length || 0,
      averageTenure: calculateAverageTenure(staffWithAddress),
      departmentDistribution: calculateDepartmentDistribution(staffWithAddress)
    },
    totalCount: count || 0
  };
}

function calculateAverageTenure(staff: StaffProfile[]): number {
  const activeStaff = staff.filter(s => s.employment_status === 'active' && s.hire_date);
  if (activeStaff.length === 0) return 0;
  
  const totalDays = activeStaff.reduce((sum, member) => {
    const hireDate = new Date(member.hire_date!);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - hireDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return sum + diffDays;
  }, 0);
  
  return Math.round(totalDays / activeStaff.length);
}

function calculateDepartmentDistribution(staff: StaffProfile[]): Record<StaffRole, number> {
  const distribution: Record<StaffRole, number> = {
    waiter: 0,
    chef: 0,
    manager: 0,
    host: 0,
    bartender: 0,
    cleaner: 0,
    other: 0,
  };

  staff.forEach((member) => {
    if (member.staff_role && distribution[member.staff_role as StaffRole] !== undefined) {
      distribution[member.staff_role as StaffRole]++;
    }
  });

  return distribution;
}

function getRoleBadgeVariant(role: StaffRole): "default" | "secondary" | "destructive" | "outline" {
  switch (role) {
    case 'manager': return 'default';
    case 'chef': return 'secondary';
    case 'waiter': return 'outline';
    default: return 'outline';
  }
}

function getStatusBadgeVariant(status: string): "default" | "secondary" | "destructive" {
  switch (status) {
    case 'active': return 'default';
    case 'inactive': return 'secondary';
    case 'terminated': return 'destructive';
    default: return 'secondary';
  }
}


export default function StaffDashboard() {
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<StaffRole | "all">("all");
  const {
    data,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ["staff-dashboard", page, search, roleFilter],
    queryFn: () => fetchStaffMetrics(page, search, roleFilter),
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6" aria-busy="true" aria-live="polite">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse" aria-label="Loading metric">
              <CardContent className="p-6">
                <div className="h-8 bg-muted rounded mb-2"></div>
                <div className="h-10 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card className="border-destructive">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-destructive mb-2">Error Loading Dashboard</h3>
            <p className="text-muted-foreground">{error.message || "Unable to load staff dashboard data."}</p>
            <Button aria-label="Retry loading dashboard" onClick={() => refetch()}>Retry</Button>
          </CardContent>
        </Card>
      </div>
    );
  }


  const { staff, recentHires, performanceMetrics, totalCount } = data!;
  // Search and Filter UI
  // Add above your staff list:
  // (This is a simple example, you may want to move it to a subcomponent)

  // ...existing code...

  // Add this before the metrics/cards section:
  // Search and Filter
  // ---
  //
  // <div className="flex flex-col md:flex-row gap-4 mb-4 items-center">
  //   <input ... />
  //   <select ... />
  //   <span ...>{totalCount} staff found</span>
  // </div>

  // ---

  const statusCounts = {
    active: staff.filter(s => s.employment_status === 'active').length,
    inactive: staff.filter(s => s.employment_status === 'inactive').length,
    terminated: staff.filter(s => s.employment_status === 'terminated').length,
  };

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Staff Management Dashboard</h1>
          <p className="text-muted-foreground">Monitor staff performance, schedules, and analytics</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" aria-label="Go to staff management">
            <Link to="/staff">
              <Users className="h-4 w-4 mr-2" />
              Manage Staff
            </Link>
          </Button>
          <Button asChild aria-label="View staff schedule">
            <Link to="/staff/schedule">
              <CalendarDays className="h-4 w-4 mr-2" />
              View Schedule
            </Link>
          </Button>
        </div>
      </div>

      {/* Search and Filter */}
    
      <div className="flex flex-col md:flex-row gap-4 mb-4 items-center">
        <input
          type="text"
          placeholder="Search staff..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="input input-bordered px-3 py-2 rounded border"
          aria-label="Search staff"
        />
        <select
          value={roleFilter}
          onChange={e => { setRoleFilter(e.target.value as StaffRole | "all"); setPage(1); }}
          className="select select-bordered px-3 py-2 rounded border"
          aria-label="Filter by role"
        >
          <option value="all">All Roles</option>
          <option value="manager">Manager</option>
          <option value="chef">Chef</option>
          <option value="waiter">Waiter</option>
          <option value="host">Host</option>
          <option value="bartender">Bartender</option>
          <option value="cleaner">Cleaner</option>
          <option value="other">Other</option>
        </select>
        <span className="ml-auto text-sm text-muted-foreground">{totalCount} staff found</span>
      </div>
      {/* Pagination */}
      <div className="flex justify-end items-center gap-2 mt-4">
        <Button
          aria-label="Previous page"
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page === 1}
        >
          Previous
        </Button>
        <span className="text-sm">Page {page}</span>
        <Button
          aria-label="Next page"
          onClick={() => setPage(p => p + 1)}
          disabled={staff.length < PAGE_SIZE}
        >
          Next
        </Button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{performanceMetrics.totalStaff}</div>
            <p className="text-xs text-muted-foreground">
              {performanceMetrics.activeStaff} active employees
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Tenure</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{performanceMetrics.averageTenure} days</div>
            <p className="text-xs text-muted-foreground">
              Across all active staff
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Staff Utilization</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {performanceMetrics.totalStaff > 0 ? Math.round((statusCounts.active / performanceMetrics.totalStaff) * 100) : 0}%
            </div>
            <Progress 
              value={(statusCounts.active / performanceMetrics.totalStaff) * 100} 
              className="mt-2"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Today</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{statusCounts.active}</div>
            <p className="text-xs text-muted-foreground">
              Staff working today
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Department Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Department Distribution</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(performanceMetrics.departmentDistribution).map(([role, count]) => {
              const numCount = count as number;
              return (
                <div key={role} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant={getRoleBadgeVariant(role as StaffRole)}>
                      {role.charAt(0).toUpperCase() + role.slice(1)}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{numCount}</span>
                    <div className="w-20">
                      <Progress 
                        value={(numCount / performanceMetrics.totalStaff) * 100} 
                        className="h-2"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Employment Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(statusCounts).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant={getStatusBadgeVariant(status)}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{count}</span>
                  <div className="w-20">
                    <Progress 
                      value={(count / performanceMetrics.totalStaff) * 100} 
                      className="h-2"
                    />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Hires */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Hires</CardTitle>
        </CardHeader>
        <CardContent>
          {recentHires.length > 0 ? (
            <div className="space-y-4">
              {recentHires.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-medium text-primary">
                        {member.first_name?.[0]}{member.last_name?.[0]}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{member.first_name} {member.last_name}</p>
                      <p className="text-sm text-muted-foreground">{member.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={getRoleBadgeVariant(member.staff_role as StaffRole)}>
                      {member.staff_role}
                    </Badge>
                    <p className="text-sm text-muted-foreground mt-1">
                      Hired {new Date(member.hire_date!).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">No recent hires</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}