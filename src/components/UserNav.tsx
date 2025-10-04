import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { User, LogOut, Calendar, ChefHat, Utensils, Heart, Shield } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useSecurity } from '@/hooks/use-security';
import { toast } from 'sonner';

export function UserNav() {
  const { user, logout } = useAuth();
  const { securityStatus } = useSecurity();
  
  const handleLogout = async () => {
    try {
      await logout();
      // Clear any cached security data on logout
      if (typeof window !== 'undefined') {
        sessionStorage.clear();
        localStorage.removeItem('security-cache');
      }
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Error logging out:', error);
      toast.error('Error logging out');
    }
  };
  
  if (!user) {
    return (
      <div className="flex items-center gap-2">
        <Button asChild variant="outline" size="sm">
          <Link to="/login">Log in</Link>
        </Button>
        <Button asChild size="sm">
          <Link to="/signup">Sign up</Link>
        </Button>
      </div>
    );
  }
  
  // Check if user can access admin dashboard
  const canAccessAdmin = user.role === 'system_admin' || user.role === 'superadmin';
  // Check if user can manage restaurants (superadmin, system_admin, restaurant_owner, or restaurant_manager)
  const canManageRestaurants = user.role === 'superadmin' || user.role === 'system_admin' || user.role === 'restaurant_owner' || user.role === 'restaurant_manager';
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground">
            <User className="h-4 w-4" />
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium">{user.name || user.email}</p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
            {user.role && (
              <div className="flex items-center gap-2">
                <p className="text-xs font-medium text-muted-foreground">{user.role}</p>
                {securityStatus && (
                  <Badge 
                    variant={securityStatus.riskLevel === 'low' ? 'default' : 'destructive'} 
                    className="text-xs"
                  >
                    <Shield className="h-3 w-3 mr-1" />
                    {securityStatus.riskLevel}
                  </Badge>
                )}
              </div>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile">Profile</Link>
        </DropdownMenuItem>
        {canAccessAdmin && (
          <DropdownMenuItem asChild>
            <Link to="/admin">Admin Dashboard</Link>
          </DropdownMenuItem>
        )}
        {canManageRestaurants && (
          <DropdownMenuItem asChild>
            <Link to="/restaurant-owner">
              <Utensils className="mr-2 h-4 w-4" />
              Restaurant Dashboard
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link to="/reservations">
            <Calendar className="mr-2 h-4 w-4" />
            My Reservations
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/favorites">
            <Heart className="mr-2 h-4 w-4" />
            My Favorites
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/chef-bookings">
            <ChefHat className="mr-2 h-4 w-4" />
            My Chef Bookings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/chefs-warehouse">
            <ChefHat className="mr-2 h-4 w-4" />
            Chefs Warehouse
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="text-red-500">
          <LogOut className="mr-2 h-4 w-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
