import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { UserRole } from '@/api/types';

type ProtectedRouteProps = {
  children: React.ReactNode;
  /** If set, only users with this role or higher can access */
  requiredRole?: UserRole;
  /** If true, redirect to /login. If false, show unauthorized message */
  redirectToLogin?: boolean;
};

const ADMIN_ROLES: UserRole[] = ['superadmin', 'system_admin'];
const OWNER_ROLES: UserRole[] = ['superadmin', 'system_admin', 'restaurant_owner'];
// NOTE: Router guards are UX-only. Row-Level Security (RLS) is the real enforcement.
// MANAGER_ROLES excludes frontline staff; STAFF_ROLES includes everyone in the hierarchy.
const MANAGER_ROLES: UserRole[] = ['superadmin', 'system_admin', 'restaurant_owner', 'restaurant_manager'];
const STAFF_ROLES: UserRole[] = ['superadmin', 'system_admin', 'restaurant_owner', 'restaurant_manager', 'restaurant_staff'];

function hasRequiredRole(userRole: UserRole | undefined, required: UserRole): boolean {
  if (!userRole) return false;
  
  switch (required) {
    case 'superadmin':
    case 'system_admin':
      return ADMIN_ROLES.includes(userRole);
    case 'restaurant_owner':
      return OWNER_ROLES.includes(userRole);
    case 'restaurant_manager':
      return MANAGER_ROLES.includes(userRole);
    case 'restaurant_staff':
      return STAFF_ROLES.includes(userRole);
    case 'customer':
      return true; // All authenticated users are at least customers
    default:
      return false;
  }
}

/**
 * ProtectedRoute — guards routes that require authentication and/or specific roles.
 * 
 * Usage:
 * <ProtectedRoute>               // Any authenticated user
 *   <ProfilePage />
 * </ProtectedRoute>
 * 
 * <ProtectedRoute requiredRole="restaurant_owner">  // Specific role
 *   <RestaurantOwnerDashboard />
 * </ProtectedRoute>
 */
export function ProtectedRoute({ children, requiredRole, redirectToLogin = true }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (!user) {
    if (redirectToLogin) {
      return <Navigate to="/login" replace state={{ returnTo: window.location.pathname }} />;
    }
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <h2 className="text-2xl font-bold">Authentication Required</h2>
        <p className="text-muted-foreground">Please log in to access this page.</p>
        <Navigate to="/login" replace state={{ returnTo: window.location.pathname }} />
      </div>
    );
  }

  if (requiredRole && !hasRequiredRole(user.role, requiredRole)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <h2 className="text-2xl font-bold text-destructive">Access Denied</h2>
        <p className="text-muted-foreground">
          You don't have permission to access this page.
        </p>
        <Navigate to="/" replace />
      </div>
    );
  }

  return <>{children}</>;
}
