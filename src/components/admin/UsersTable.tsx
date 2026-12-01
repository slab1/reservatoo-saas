
// React and Hooks
import { useState } from "react";

// React Query
import { useQuery } from "@tanstack/react-query";

// Notification
import { toast } from "sonner";

// API
import { userRoleApi, UserWithRoleProfile } from "@/api/userRole";
import { roleApi } from "@/api/role";
import { isApiError } from "@/api/utils";

// Types
import { UserRole } from "@/api/types";

// Shared helpers
import { getRoleBadgeStyles } from "@/lib/roleStyles";

// Auth Hook
import { useAuth } from "@/hooks/use-auth";

// UI Components
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { AlertCircle } from "lucide-react";

// Custom Components
import { UserSearchInput } from "./users/UserSearchInput";
import { UserTableRow } from "./users/UserTableRow";

export function UsersTable() {
  const [searchTerm, setSearchTerm] = useState("");
  const { user: currentUser } = useAuth();
  const [selectedUser, setSelectedUser] = useState<UserWithRoleProfile | null>(null);
  const [updateSuccess, setUpdateSuccess] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const {
    data: users = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const userData = await userRoleApi.getAllRoles();

      // Handle potential error response using standardized type guard
      if (isApiError(userData)) {
        return [];
      }

      return (userData || []) as UserWithRoleProfile[];
    },
  });

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (processingId) return;
    setProcessingId(userId);

    if (!currentUser || !currentUser.role) {
      toast.error("You don't have permission to update roles");
      setProcessingId(null);
      return;
    }

    // Special case: prevent superadmins from downgrading themselves (optional protection)
    if (
      userId === currentUser.id &&
      currentUser.role === "superadmin" &&
      newRole !== "superadmin"
    ) {
      toast.error("Superadmins cannot downgrade their own role");
      setProcessingId(null);
      return;
    }

    try {
      const canManage = await roleApi.canManageRole(
        currentUser.role as UserRole,
        newRole as UserRole
      );

      if (!canManage) {
        toast.error(`You don't have permission to assign the ${newRole} role`);
        return;
      }

      const result = await userRoleApi.updateRole(userId, newRole as UserRole);

      if (isApiError(result)) {
        throw new Error(result.error);
      }

      toast.success(`User role updated to ${newRole}`);
      setUpdateSuccess(true);
      setTimeout(() => setUpdateSuccess(false), 2000);
      refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update user role"
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleStatus = async (userId: string, isActive: boolean) => {
    if (processingId) return;
    setProcessingId(userId);

    if (!currentUser || !currentUser.role) {
      toast.error("You don't have permission to change user status");
      setProcessingId(null);
      return;
    }

    if (userId === currentUser.id) {
      toast.error("You cannot deactivate your own account");
      setProcessingId(null);
      return;
    }

    try {
      const result = await userRoleApi.toggleStatus(userId, isActive);
      
      if (isApiError(result)) {
        throw new Error(result.error);
      }

      toast.success(`User ${isActive ? 'activated' : 'deactivated'} successfully`);
      refetch();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update user status"
      );
    } finally {
      setProcessingId(null);
    }
  };

  const filteredUsers = users.filter((user: UserWithRoleProfile) => {
    const searchLower = searchTerm.toLowerCase();
    const fullName = `${user.profiles?.first_name || ""} ${
      user.profiles?.last_name || ""
    }`.toLowerCase();
    const email = user.profiles?.email?.toLowerCase() || "";

    return fullName.includes(searchLower) || email.includes(searchLower);
  });

  const handleViewDetails = (user: UserWithRoleProfile) => {
    setSelectedUser(user);
  };

  if (error) {
    return (
      <Alert variant="destructive" className="mb-4">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Error loading users: {(error as Error).message}
        </AlertDescription>
      </Alert>
    );
  }

  const manageableRoles = currentUser?.role
    ? roleApi.getManageableRoles(currentUser.role as UserRole)
    : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Users & Permissions</CardTitle>
        <CardDescription>Manage platform users and their access roles</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <UserSearchInput 
          searchTerm={searchTerm} 
          onSearchChange={setSearchTerm} 
        />

        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : (
          <div className="border rounded-md overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[150px]">Name</TableHead>
                  <TableHead className="min-w-[200px]">Email</TableHead>
                  <TableHead className="min-w-[120px]">Role</TableHead>
                  <TableHead className="hidden lg:table-cell min-w-[120px]">Join Date</TableHead>
                  <TableHead className="text-right min-w-[180px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center">
                      No users found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user: UserWithRoleProfile) => (
                    <UserTableRow
                      key={user.id}
                      user={user}
                      currentUserRole={currentUser?.role || undefined}
                      manageableRoles={manageableRoles}
                      getRoleBadgeStyles={getRoleBadgeStyles}
                      onRoleChange={handleRoleChange}
                      onToggleStatus={handleToggleStatus}
                      onViewDetails={handleViewDetails}
                      isProcessing={processingId === user.id}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {updateSuccess && (
          <Alert className="mt-4 bg-green-50 border-green-200">
            <AlertDescription className="text-green-700">
              User role updated successfully!
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
