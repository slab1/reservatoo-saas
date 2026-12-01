import { UserRole } from "@/api/types";

/**
 * Shared badge styling for role badges, used by every admin user table.
 */
export function getRoleBadgeStyles(role: UserRole | string | null): string {
  switch (role) {
    case "superadmin":
      return "bg-purple-200 text-purple-900";
    case "system_admin":
      return "bg-purple-100 text-purple-800";
    case "restaurant_owner":
      return "bg-blue-200 text-blue-900";
    case "restaurant_manager":
      return "bg-blue-100 text-blue-800";
    case "inventory_manager":
      return "bg-green-200 text-green-900";
    case "restaurant_staff":
      return "bg-green-100 text-green-800";
    case "customer":
      return "bg-gray-100 text-gray-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}
