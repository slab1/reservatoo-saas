
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye } from "lucide-react";
import { UserRole } from "@/api/types";

type UserWithRole = {
  id: string;
  user_id: string;
  role: UserRole | null;
  created_at: string;
  updated_at: string;
  profiles: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  } | null;
};

interface UserDetailsDialogProps {
  user: UserWithRole;
  onViewDetails: (user: UserWithRole) => void;
  getRoleBadgeStyles: (role: UserRole | null) => string;
}

export function UserDetailsDialog({ user, onViewDetails, getRoleBadgeStyles }: UserDetailsDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onViewDetails(user)}
        >
          <Eye className="h-4 w-4 mr-1" /> View Details
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>User Details</DialogTitle>
          <DialogDescription>
            Complete information about the user
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium">Full Name</h4>
              <p>
                {user.profiles?.first_name && user.profiles?.last_name
                  ? `${user.profiles.first_name} ${user.profiles.last_name}`
                  : "Unknown User"}
              </p>
            </div>
            <div>
              <h4 className="text-sm font-medium">Email</h4>
              <p>{user.profiles?.email || "No email available"}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium">Role</h4>
              <Badge
                className={getRoleBadgeStyles(user.role)}
                variant="outline"
              >
                {user.role
                  ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
                  : "No Role"}
              </Badge>
            </div>
            <div>
              <h4 className="text-sm font-medium">Member Since</h4>
              <p>{new Date(user.created_at).toLocaleDateString()}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium">Last Updated</h4>
              <p>{new Date(user.updated_at).toLocaleDateString()}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium">User ID</h4>
              <p className="text-xs text-muted-foreground break-all">
                {user.user_id}
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
