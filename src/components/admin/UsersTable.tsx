// React and Hooks
import { useState } from "react";

// React Query
import { useQuery } from "@tanstack/react-query";

// Notification
import { toast } from "sonner";

// API
import { userRoleApi } from "@/api/userRole";
import { roleApi } from "@/api/role";

// Types
import { Profile, UserRole } from "@/api/types";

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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

// Icons
import { AlertCircle, Eye } from "lucide-react";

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

export function UsersTable() {
  const [searchTerm, setSearchTerm] = useState("");
  const { user: currentUser } = useAuth();
  const [selectedUser, setSelectedUser] = useState<UserWithRole | null>(null);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  const {
    data: users = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      try {
        const userData = await userRoleApi.getAllRoles();
        console.log("Fetched user data:", userData);
        
        // Handle potential error response
        if (userData && 'error' in userData) {
          console.error("Error in getAllRoles:", userData.error);
          return [];
        }
        
        return (userData || []) as UserWithRole[];
      } catch (error) {
        console.error("Query error:", error);
        return [];
      }
    },
  });

  const handleRoleChange = async (userId: string, newRole: string) => {
    console.log(`Starting role change for user ${userId} to ${newRole}`);
    console.log(`Current user:`, currentUser);
    
    if (!currentUser || !currentUser.role) {
      toast.error("You don't have permission to update roles");
      return;
    }

    // Special case: prevent superadmins from downgrading themselves (optional protection)
    if (
      userId === currentUser.id &&
      currentUser.role === "superadmin" &&
      newRole !== "superadmin"
    ) {
      console.log("Preventing superadmin self-downgrade");
      toast.error("Superadmins cannot downgrade their own role");
      return;
    }

    try {
      console.log(`Checking if ${currentUser.role} can manage ${newRole}`);
      const canManage = await roleApi.canManageRole(
        currentUser.role as UserRole,
        newRole as UserRole
      );
      console.log(`Can manage result: ${canManage}`);

      if (!canManage) {
        toast.error(`You don't have permission to assign the ${newRole} role`);
        return;
      }

      console.log(`Updating role for user ${userId} to ${newRole}`);
      const result = await userRoleApi.updateRole(userId, newRole as UserRole);
      console.log("Update role result:", result);
      
      // Type guard to check if the result is an error
      const isErrorResult = (res: any): res is { error: string } => {
        return res && typeof res === 'object' && 'error' in res && typeof res.error === 'string';
      };

      // Type guard to check if the result is a success response
      const isSuccessResult = (res: any): res is { id: any; role: UserRole } => {
        return res && typeof res === 'object' && 'id' in res && 'role' in res && !('error' in res);
      };

      if (isErrorResult(result)) {
        console.error("Role update failed with error:", result.error);
        throw new Error(result.error);
      }
      
      if (isSuccessResult(result)) {
        console.log("Role update successful");
        toast.success(`User role updated to ${newRole}`);
        setUpdateSuccess(true);
        setTimeout(() => setUpdateSuccess(false), 2000);
        refetch();
      } else {
        console.error("Unexpected response format:", result);
        throw new Error('Unexpected response format from role update');
      }
    } catch (error) {
      console.error("Error updating user role:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to update user role"
      );
    }
  };

  const filteredUsers = users.filter((user: UserWithRole) => {
    const searchLower = searchTerm.toLowerCase();
    const fullName = `${user.profiles?.first_name || ""} ${
      user.profiles?.last_name || ""
    }`.toLowerCase();
    const email = user.profiles?.email?.toLowerCase() || "";

    return fullName.includes(searchLower) || email.includes(searchLower);
  });

  const handleViewDetails = (user: UserWithRole) => {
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

  const ROLES: UserRole[] = [
    "user",
    "staff",
    "manager",
    "admin",
    "superadmin",
  ];

  const manageableRoles = currentUser?.role
    ? roleApi.getManageableRoles(currentUser.role as UserRole)
    : [];

  console.log(`Current user role: ${currentUser?.role}`);
  console.log(`Manageable roles: ${manageableRoles.join(', ')}`);

  const getRoleBadgeStyles = (role: UserRole | null) => {
    switch (role) {
      case "superadmin":
        return "bg-purple-200 text-purple-900";
      case "admin":
        return "bg-purple-100 text-purple-800";
      case "manager":
        return "bg-blue-100 text-blue-800";
      case "staff":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Users & Permissions</h2>
      </div>

      <div>
        <Input
          placeholder="Search users..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm mb-4"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : (
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Join Date</TableHead>
                <TableHead className="w-[240px]">Actions</TableHead>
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
                filteredUsers.map((user: UserWithRole) => (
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
                          ? user.role.charAt(0).toUpperCase() +
                            user.role.slice(1)
                          : "No Role"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="flex items-center gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewDetails(user)}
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
                                <h4 className="text-sm font-medium">
                                  Full Name
                                </h4>
                                <p>
                                  {user.profiles?.first_name &&
                                  user.profiles?.last_name
                                    ? `${user.profiles.first_name} ${user.profiles.last_name}`
                                    : "Unknown User"}
                                </p>
                              </div>
                              <div>
                                <h4 className="text-sm font-medium">Email</h4>
                                <p>
                                  {user.profiles?.email || "No email available"}
                                </p>
                              </div>
                              <div>
                                <h4 className="text-sm font-medium">Role</h4>
                                <Badge
                                  className={getRoleBadgeStyles(user.role)}
                                  variant="outline"
                                >
                                  {user.role
                                    ? user.role.charAt(0).toUpperCase() +
                                      user.role.slice(1)
                                    : "No Role"}
                                </Badge>
                              </div>
                              <div>
                                <h4 className="text-sm font-medium">
                                  Member Since
                                </h4>
                                <p>
                                  {new Date(
                                    user.created_at
                                  ).toLocaleDateString()}
                                </p>
                              </div>
                              <div>
                                <h4 className="text-sm font-medium">
                                  Last Updated
                                </h4>
                                <p>
                                  {new Date(
                                    user.updated_at
                                  ).toLocaleDateString()}
                                </p>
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

                      {currentUser?.role ? (
                        <Select
                          defaultValue={user.role || ""}
                          onValueChange={(value) =>
                            handleRoleChange(user.user_id, value as UserRole)
                          }
                        >
                          <SelectTrigger className="w-[130px]">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            {ROLES.map((role) => {
                              // For superadmins, show all roles as selectable
                              // For others, only show manageable roles
                              const canAssign = currentUser.role === 'superadmin' || manageableRoles.includes(role);
                              
                              console.log(`Role ${role}: canAssign = ${canAssign} (user role: ${currentUser.role}, manageable: [${manageableRoles.join(', ')}])`);
                              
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
                      ) : (
                        <Button
                          variant="outline"
                          disabled
                          className="w-[130px]"
                        >
                          No permission
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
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
    </div>
  );
}
