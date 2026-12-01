
import { ReactNode, useState } from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { UserDetailsDialog } from "./UserDetailsDialog";
import { UserRoleSelector } from "./UserRoleSelector";
import { UserRole } from "@/api/types";
import { UserWithRoleProfile } from "@/api/userRole";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface UserTableRowProps {
  user: UserWithRoleProfile;
  currentUserRole: string | undefined;
  manageableRoles: UserRole[];
  onViewDetails: (user: UserWithRoleProfile) => void;
  onRoleChange: (userId: string, newRole: UserRole) => void;
  onToggleStatus: (userId: string, isActive: boolean) => void;
  getRoleBadgeStyles: (role: UserRole | null) => string;
  isProcessing?: boolean;
  extraCell?: ReactNode;
  extraActions?: ReactNode;
}

export function UserTableRow({
  user,
  currentUserRole,
  manageableRoles,
  onViewDetails,
  onRoleChange,
  onToggleStatus,
  getRoleBadgeStyles,
  isProcessing = false,
  extraCell,
  extraActions,
}: UserTableRowProps) {
  const isActive = user.is_active ?? true;
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<boolean | null>(null);

  const handleToggle = (checked: boolean) => {
    if (isProcessing) return;
    setPendingToggle(checked);
    setShowConfirmDialog(true);
  };

  const confirmToggle = () => {
    if (pendingToggle !== null) {
      onToggleStatus(user.user_id, pendingToggle);
      setShowConfirmDialog(false);
      setPendingToggle(null);
    }
  };

  const cancelToggle = () => {
    setShowConfirmDialog(false);
    setPendingToggle(null);
  };

  const isActionProcessing = isProcessing;

  return (
    <>
      <TableRow key={user.user_id} className={`${!isActive ? "bg-slate-50 opacity-70" : ""} ${isProcessing ? "animate-pulse" : ""}`}>

        <TableCell className="font-medium">
          <div className="flex flex-col">
            <p>
              {user.profiles
                ? `${user.profiles.first_name || ""} ${user.profiles.last_name || ""}`.trim() || "No Name"
                : user.role 
                  ? `${user.role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} (No Profile)`
                  : "Unknown User"}
            </p>
            {!isActive && (
              <span className="text-[10px] font-bold text-red-500 uppercase">Deactivated</span>
            )}
          </div>
        </TableCell>
        <TableCell>{user.profiles?.email || "No email"}</TableCell>
        <TableCell>
          <Badge
            className={getRoleBadgeStyles(user.role)}
            variant="outline"
          >
            {user.role
              ? user.role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
              : "Customer"}
          </Badge>
        </TableCell>
        <TableCell className="hidden lg:table-cell">
          {user.created_at && user.created_at !== "N/A"
            ? new Date(user.created_at).toLocaleDateString()
            : "N/A"}
        </TableCell>
        {extraCell}
        <TableCell>
          <div className="flex items-center justify-end gap-3">
            {extraActions}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Switch
                    checked={isActive}
                    onCheckedChange={handleToggle}
                    className="data-[state=checked]:bg-green-500"
                    disabled={isActionProcessing}
                    aria-label={isActive ? "Deactivate User" : "Activate User"}
                  />
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isActive ? "Deactivate User" : "Activate User"}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <div className="flex items-center gap-1">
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
                disabled={isActionProcessing}
              />
            </div>
          </div>
        </TableCell>
      </TableRow>

        <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{pendingToggle ? "Deactivate User?" : "Activate User?"}</AlertDialogTitle>
              <AlertDialogDescription>
                {pendingToggle
                  ? "This will deactivate the user account. They will not be able to log in."
                  : "This will activate the user account. They will be able to log in."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={cancelToggle}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmToggle}
                className={pendingToggle ? "bg-red-600 hover:bg-red-700" : ""}
              >
                {pendingToggle ? "Deactivate" : "Activate"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
