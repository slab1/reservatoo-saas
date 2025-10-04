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

async function fetchStaffMetrics(): Promise<{
  staff: StaffProfile[];
  recentHires: StaffProfile[];
  upcomingSchedules: any[];
  performanceMetrics: any;
}> {
  const { data: staff, error } = await (supabase as any)
    .from("profiles")
    .select("id, first_name, last_name, staff_role, employment_status, hire_date, created_at, updated_at, phone, email, role")
    .eq("role", "staff");

  if (error) throw error;

  const staffData = (staff || []) as any[];

  const recentHires = [...staffData]
    .filter((m: any) => m.hire_date)
    .sort((a: any, b: any) => new Date(b.hire_date || "").getTime() - new Date(a.hire_date || "").getTime())
    .slice(0, 5);

  return {
    staff: staffData.map((s: any) => ({ ...s, address: '', reservations: [] })) as StaffProfile[],
    recentHires: recentHires.map((s: any) => ({ ...s, address: '', reservations: [] })) as StaffProfile[],
    upcomingSchedules: [],
    performanceMetrics: {
      totalStaff: staffData.length,
      activeStaff: staffData.filter((s: any) => s.employment_status === 'active').length,
      averageTenure: calculateAverageTenure(staffData.map((s: any) => ({ ...s, address: '', reservations: [] })) as StaffProfile[]),
      departmentDistribution: calculateDepartmentDistribution(staffData.map((s: any) => ({ ...s, address: '', reservations: [] })) as StaffProfile[])
    }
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
  const { data, isLoading, error } = useQuery({
    queryKey: ["staff-dashboard"],
    queryFn: fetchStaffMetrics,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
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
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-destructive mb-2">Error Loading Dashboard</h3>
            <p className="text-muted-foreground">Unable to load staff dashboard data.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { staff, recentHires, performanceMetrics } = data!;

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
          <Button asChild variant="outline">
            <Link to="/staff">
              <Users className="h-4 w-4 mr-2" />
              Manage Staff
            </Link>
          </Button>
          <Button asChild>
            <Link to="/staff/schedule">
              <CalendarDays className="h-4 w-4 mr-2" />
              View Schedule
            </Link>
          </Button>
        </div>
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