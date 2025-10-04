import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { StaffProfile, StaffRole } from "@/api/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

interface StaffFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffMember?: StaffProfile | null;
  onSuccess: () => void;
}

export function StaffForm({ open, onOpenChange, staffMember, onSuccess }: StaffFormProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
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
    if (staffMember) {
      setFormData({
        first_name: staffMember.first_name || "",
        last_name: staffMember.last_name || "",
        email: staffMember.email || "",
        phone: staffMember.phone || "",
        staff_role: (staffMember.staff_role as StaffRole) || "waiter",
        employment_status: staffMember.employment_status || "active",
        hire_date: staffMember.hire_date || "",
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
        // Update existing staff member
        const { error } = await (supabase as any)
          .from("profiles")
          .update({
            first_name: formData.first_name,
            last_name: formData.last_name,
            email: formData.email,
            phone: formData.phone,
            staff_role: formData.staff_role,
            employment_status: formData.employment_status,
            hire_date: formData.hire_date,
          })
          .eq("id", staffMember.id);

        if (error) throw error;

        toast({
          title: "Staff member updated",
          description: "The staff member has been successfully updated.",
        });
      } else {
        // Check if email already exists
        const { data: existing } = await supabase
          .from("profiles")
          .select("id")
          .eq("email", formData.email)
          .single();

        if (existing) {
          throw new Error("A staff member with this email already exists.");
        }

        // Create new staff member
        const { error } = await (supabase as any)
          .from("profiles")
          .insert({
            first_name: formData.first_name,
            last_name: formData.last_name,
            email: formData.email,
            phone: formData.phone,
            staff_role: formData.staff_role,
            employment_status: formData.employment_status,
            hire_date: formData.hire_date,
            role: "staff",
          });

        if (error) throw error;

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
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="first_name">First Name</Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">Last Name</Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                required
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
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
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

          <div className="space-y-2">
            <Label htmlFor="hire_date">Hire Date</Label>
            <Input
              id="hire_date"
              type="date"
              value={formData.hire_date}
              onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <LoadingSpinner className="mr-2 h-4 w-4" />}
              {staffMember ? "Update" : "Add"} Staff Member
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}