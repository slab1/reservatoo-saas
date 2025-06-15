
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { UserRole } from "@/api/types";

interface UserRoleSelectorProps {
  currentRole: UserRole | null;
  userId: string;
  userRole: string | undefined;
  manageableRoles: UserRole[];
  onRoleChange: (userId: string, newRole: UserRole) => void;
}

const ROLES: UserRole[] = [
  "user",
  "staff",
  "manager",
  "admin",
  "superadmin",
];

export function UserRoleSelector({ 
  currentRole, 
  userId, 
  userRole, 
  manageableRoles, 
  onRoleChange 
}: UserRoleSelectorProps) {
  if (!userRole) {
    return (
      <Button variant="outline" disabled className="w-[130px]">
        No permission
      </Button>
    );
  }

  console.log(`UserRoleSelector - Current user role: ${userRole}, manageable roles: ${manageableRoles.join(', ')}`);
  console.log(`Target user current role: ${currentRole}`);

  return (
    <Select
      value={currentRole || ""}
      onValueChange={(value) => onRoleChange(userId, value as UserRole)}
    >
      <SelectTrigger className="w-[130px]">
        <SelectValue placeholder="Select role" />
      </SelectTrigger>
      <SelectContent>
        {ROLES.map((role) => {
          // For superadmins, show all roles as selectable
          // For others, only show manageable roles
          const canAssign = userRole === 'superadmin' || manageableRoles.includes(role);
          
          console.log(`Role ${role}: canAssign = ${canAssign} (userRole: ${userRole}, in manageable: ${manageableRoles.includes(role)})`);
          
          return (
            <SelectItem
              key={role}
              value={role}
              disabled={!canAssign}
            >
              {role.charAt(0).toUpperCase() + role.slice(1)}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
