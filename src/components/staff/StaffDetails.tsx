import React from "react";
import { StaffProfile, StaffRole } from "@/api/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CalendarDays, Mail, Phone, Clock, User, Briefcase } from "lucide-react";

interface StaffDetailsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffMember: StaffProfile | null;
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

function calculateTenure(hireDate: string): string {
  const hire = new Date(hireDate);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - hire.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 30) {
    return `${diffDays} days`;
  } else if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months} month${months > 1 ? 's' : ''}`;
  } else {
    const years = Math.floor(diffDays / 365);
    const remainingMonths = Math.floor((diffDays % 365) / 30);
    return `${years} year${years > 1 ? 's' : ''}${remainingMonths > 0 ? `, ${remainingMonths} month${remainingMonths > 1 ? 's' : ''}` : ''}`;
  }
}

export function StaffDetails({ open, onOpenChange, staffMember }: StaffDetailsProps) {
  if (!staffMember) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-sm font-medium text-primary">
                {staffMember.first_name?.[0]}{staffMember.last_name?.[0]}
              </span>
            </div>
            {staffMember.first_name} {staffMember.last_name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status and Role */}
          <div className="flex gap-2">
            <Badge variant={getRoleBadgeVariant(staffMember.staff_role as StaffRole)}>
              {staffMember.staff_role}
            </Badge>
            <Badge variant={getStatusBadgeVariant(staffMember.employment_status!)}>
              {staffMember.employment_status}
            </Badge>
          </div>

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span>{staffMember.email}</span>
              </div>
              {staffMember.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{staffMember.phone}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Employment Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Employment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Position</span>
                  </div>
                  <p className="text-sm text-muted-foreground capitalize">
                    {staffMember.staff_role}
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Status</span>
                  </div>
                  <p className="text-sm text-muted-foreground capitalize">
                    {staffMember.employment_status}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <CalendarDays className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Hire Date</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {staffMember.hire_date 
                      ? new Date(staffMember.hire_date).toLocaleDateString()
                      : "Not specified"
                    }
                  </p>
                </div>
                {staffMember.hire_date && (
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium">Tenure</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {calculateTenure(staffMember.hire_date)}
                    </p>
                  </div>
                )}
              </div>

              {staffMember.termination_date && (
                <>
                  <Separator />
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CalendarDays className="h-4 w-4 text-destructive" />
                      <span className="text-sm font-medium text-destructive">Termination Date</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {new Date(staffMember.termination_date).toLocaleDateString()}
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* System Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">System Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium">Created</span>
                  <p className="text-sm text-muted-foreground">
                    {new Date(staffMember.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <span className="text-sm font-medium">Last Updated</span>
                  <p className="text-sm text-muted-foreground">
                    {new Date(staffMember.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}