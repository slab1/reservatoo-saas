import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { userRoleApi } from "@/api/userRole";
import { roleApi } from "@/api/role";
import { UserRole } from "@/api/types";
<<<<<<< HEAD
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
=======
import { useAuth } from "@/hooks/use-auth";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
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
import { AlertCircle } from "lucide-react";
import { 
  Alert,
  AlertDescription 
} from "@/components/ui/alert";

type UserWithRole = {
  id: string;
  user_id: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
  profiles: {
    first_name: string;
    last_name: string;
    email: string;
  };
};

export function UsersTable() {
  const [searchTerm, setSearchTerm] = useState("");
  const { user: currentUser } = useAuth();

  const { data: users, isLoading, error, refetch } = useQuery({
    queryKey: ["users"],
    queryFn: userRoleApi.getAllRoles,
  });

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    if (!currentUser || !currentUser.role) {
      toast.error("You don't have permission to update roles");
      return;
    }

    // Check if current user can assign this role
    if (!roleApi.canManageRole(currentUser.role, newRole)) {
      toast.error(`You don't have permission to assign the ${newRole} role`);
      return;
    }

    try {
      await userRoleApi.updateRole(userId, newRole);
      toast.success(`User role updated to ${newRole}`);
      refetch();
    } catch (error) {
      console.error("Error updating user role:", error);
      toast.error("Failed to update user role");
    }
  };

<<<<<<< HEAD
  // Convert and filter users to expected type
  const filteredUsers = (
    ((users as unknown) as UserWithRole[]) || []
  ).filter((user) => {
    // Ensure profiles is a valid object
    if (!user.profiles || typeof user.profiles !== "object") return false;

=======
  const filteredUsers = users?.filter((user: any) => {
    if (!user.profiles) return false;
    
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
    const searchLower = searchTerm.toLowerCase();
    const fullName = `${user.profiles.first_name} ${user.profiles.last_name}`.toLowerCase();
    const email = user.profiles.email?.toLowerCase() || "";
    return fullName.includes(searchLower) || email.includes(searchLower);
  });

  if (error) {
    return <div>Error loading users: {(error as Error).message}</div>;
  }

<<<<<<< HEAD
  const ROLES: UserRole[] = ["user", "staff", "manager", "admin", "superadmin"];
=======
  // All available roles
  const ROLES: UserRole[] = ['user', 'staff', 'manager', 'admin', 'superadmin'];
  
  // Get roles current user can manage
  const manageableRoles = currentUser?.role 
    ? roleApi.getManageableRoles(currentUser.role)
    : [];
  
  // Add current user's role level if they're admin or superadmin
  if (currentUser?.role === 'admin') {
    manageableRoles.push('admin');
  }
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72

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

      {currentUser?.role === 'superadmin' && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            As a superadmin, you can manage all user roles including other admins.
          </AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div>Loading users...</div>
      ) : (
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Join Date</TableHead>
                <TableHead>Actions</TableHead>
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
                      {`${user.profiles.first_name} ${user.profiles.last_name}`}
                    </TableCell>
                    <TableCell>{user.profiles.email}</TableCell>
                    <TableCell>
<<<<<<< HEAD
                      <div
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          user.role === "superadmin"
                            ? "bg-purple-100 text-purple-800"
                            : user.role === "admin"
                            ? "bg-purple-100 text-purple-800"
                            : user.role === "manager"
                            ? "bg-blue-100 text-blue-800"
                            : user.role === "staff"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {user.role.charAt(0).toUpperCase() +
                          user.role.slice(1)}
=======
                      <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        user.role === 'superadmin' ? 'bg-purple-200 text-purple-900' :
                        user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                        user.role === 'manager' ? 'bg-blue-100 text-blue-800' :
                        user.role === 'staff' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
                      </div>
                    </TableCell>
                    <TableCell>
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
<<<<<<< HEAD
                      <Select
                        value={user.role}
                        onValueChange={(value) =>
                          handleRoleChange(user.user_id, value as UserRole)
                        }
                      >
                        <SelectTrigger className="w-[130px]">
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLES.map((role) => (
                            <SelectItem key={role} value={role}>
                              {role.charAt(0).toUpperCase() + role.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
=======
                      {/* Disable role management for users with equal/higher roles than current user */}
                      {currentUser?.role && roleApi.canManageRole(currentUser.role, user.role) ? (
                        <Select 
                          value={user.role} 
                          onValueChange={(value) => handleRoleChange(user.user_id, value as UserRole)}
                        >
                          <SelectTrigger className="w-[130px]">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            {/* Show only roles the current user can assign */}
                            {ROLES.filter(role => 
                              currentUser.role === 'superadmin' || 
                              manageableRoles.includes(role)
                            ).map((role) => (
                              <SelectItem key={role} value={role}>
                                {role.charAt(0).toUpperCase() + role.slice(1)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Button variant="outline" disabled className="w-[130px]">
                          No permission
                        </Button>
                      )}
>>>>>>> 9be71f04a7e41aec34bcbda94897bb4537c3db72
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
