
import { TableCell, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { UserDetailsDialog } from "./UserDetailsDialog";
import { UserRoleSelector } from "./UserRoleSelector";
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

interface UserTableRowProps {
  user: UserWithRole;
  currentUserRole: string | undefined;
  manageableRoles: UserRole[];
  onViewDetails: (user: UserWithRole) => void;
  onRoleChange: (userId: string, newRole: UserRole) => void;
  getRoleBadgeStyles: (role: UserRole | null) => string;
}

export function UserTableRow({
  user,
  currentUserRole,
  manageableRoles,
  onViewDetails,
  onRoleChange,
  getRoleBadgeStyles,
}: UserTableRowProps) {
  return (
    <TableRow key={user.user_id}>
      <TableCell className="font-medium">
        <p>
          {`${user.profiles?.first_name || ""} ${
            user.profiles?.last_name || ""
          }`.trim() || "Unknown User"}
        </p>
      </TableCell>
      <TableCell>{user.profiles?.email || "No email"}</TableCell>
      <TableCell>
        <Badge
          className={getRoleBadgeStyles(user.role)}
          variant="outline"
        >
          {user.role
            ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
            : "No Role"}
        </Badge>
      </TableCell>
      <TableCell>
        {new Date(user.created_at).toLocaleDateString()}
      </TableCell>
      <TableCell className="flex items-center gap-2">
        <UserDetailsDialog
          user={user}
          onViewDetails={onViewDetails}
          getRoleBadgeStyles={getRoleBadgeStyles}
        />
        <UserRoleSelector
          currentRole={user.role}
          userId={user.user_id}
          userRole={currentUserRole}
          manageableRoles={manageableRoles}
          onRoleChange={onRoleChange}
        />
      </TableCell>
    </TableRow>
  );
}
