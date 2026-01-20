import React, { useState, useEffect } from "react";
import { staffApi, Staff } from "@/api/staff";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { StaffRole } from "@/api/types";
import { usePartnerSubscription } from "@/hooks/use-partner-subscription";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { profileApi } from "@/api/profile";

interface StaffFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffMember?: Staff | null;
  restaurantId?: string;
  onSuccess: () => void;
}

export function StaffForm({ open, onOpenChange, staffMember, restaurantId, onSuccess }: StaffFormProps) {
  const { toast } = useToast();
  const { subscription, loading: subscriptionLoading } = usePartnerSubscription();
  const [loading, setLoading] = useState(false);
  const [currentStaffCount, setCurrentStaffCount] = useState(0);
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    staff_role: "waiter" as StaffRole,
    employment_status: "active" as "active" | "inactive" | "terminated",
    hire_date: "",
  });

  useEffect(() => {
    if (open) {
      const fetchStaffCount = async () => {
        const staff = restaurantId 
          ? await staffApi.getByRestaurant(restaurantId) 
          : await staffApi.getAll();
        setCurrentStaffCount(staff.length);
      };
      fetchStaffCount();
    }
  }, [open, restaurantId]);

  const isLimitReached = 
    !staffMember && 
    subscription?.maxStaff !== null && 
    currentStaffCount >= (subscription?.maxStaff || 0);

  useEffect(() => {
    if (staffMember) {
      setFormData({
        first_name: staffMember.profiles?.first_name || "",
        last_name: staffMember.profiles?.last_name || "",
        email: staffMember.profiles?.email || "",
        phone: staffMember.profiles?.phone || "",
        staff_role: (staffMember.role as StaffRole) || "waiter",
        employment_status: staffMember.is_active ? "active" : "inactive",
        hire_date: "",
      });
    } else {
      setFormData({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        staff_role: "waiter",
        employment_status: "active",
        hire_date: "",
      });
    }
  }, [staffMember]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (staffMember) {
        const updated = await staffApi.update(staffMember.id, {
          role: formData.staff_role,
          is_active: formData.employment_status === 'active'
        });
        if (!updated) throw new Error('Failed to update staff member.');
        toast({
          title: "Staff member updated",
          description: "The staff member has been successfully updated.",
        });
      } else {
        const profile = await profileApi.getByEmail(formData.email);
        
        if (!profile) {
          throw new Error(`User with email ${formData.email} not found. Staff members must have an account first.`);
        }

        const newStaff = await staffApi.create({
          user_id: profile.id,
          restaurant_id: restaurantId!,
          role: formData.staff_role,
          is_active: formData.employment_status === 'active',
        } as any);

        if (!newStaff) throw new Error('Failed to create staff member.');

        toast({
          title: "Staff member added",
          description: "The new staff member has been successfully added.",
        });
      }
      onSuccess();
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "An error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {staffMember ? "Edit Staff Member" : "Add New Staff Member"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isLimitReached && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Staff limit reached</AlertTitle>
              <AlertDescription>
                Your current plan ({subscription?.planName}) allows up to {subscription?.maxStaff} staff members. 
                Please upgrade your plan to add more staff.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="first_name">First Name</Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                required
                disabled={!!staffMember} // Profile info should be edited in profile
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">Last Name</Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                required
                disabled={!!staffMember}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              disabled={!!staffMember}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              disabled={!!staffMember}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="staff_role">Role</Label>
              <Select
                value={formData.staff_role}
                onValueChange={(value) => setFormData({ ...formData, staff_role: value as StaffRole })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="waiter">Waiter</SelectItem>
                  <SelectItem value="chef">Chef</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="host">Host</SelectItem>
                  <SelectItem value="bartender">Bartender</SelectItem>
                  <SelectItem value="cleaner">Cleaner</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="employment_status">Status</Label>
              <Select
                value={formData.employment_status}
                onValueChange={(value) => setFormData({ ...formData, employment_status: value as "active" | "inactive" | "terminated" })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="terminated">Terminated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || (isLimitReached && !staffMember)}>
              {loading ? <LoadingSpinner size="sm" className="mr-2" /> : null}
              {staffMember ? "Update Staff" : "Add Staff"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}