
import React from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { ROLE_HIERARCHY, ROLE_GROUP_DISPLAY } from "@/api/types";
import {
  LayoutDashboard,
  Users,
  StarOff,
  Utensils,
  CalendarDays,
  MapPin,
  CreditCard,
  LogOut,
  LifeBuoy,
  Database,
  Activity,
  BarChart3,
  Target,
  TrendingUp
} from "lucide-react";

interface AdminSidebarProps {
  user: {
    id: string;
    email: string;
    name?: string;
    role: string;
    phone?: string;
    address?: string;
  };
  activeTab: string;
  onTabChange: (tab: string) => void;
  canManageUsers: boolean;
  canCreateDemoPayments: boolean;
  canManageDatabase: boolean;
  canManageStaff: boolean;
  isRestaurantOwner?: boolean; // Optional prop for restaurant owner check
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  user,
  activeTab,
  onTabChange,
  canManageUsers,
  canCreateDemoPayments,
  canManageDatabase,
  canManageStaff,
}) => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  
  const getInitials = () => {
    if (!user?.email) return "U";
    const nameParts = user.email.split('@')[0].split('.');
    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase();
    }
    return user.email.substring(0, 2).toUpperCase();
  };

  const getRoleGroup = (role: string): string => {
    const roleInfo = ROLE_HIERARCHY[role as keyof typeof ROLE_HIERARCHY];
    return ROLE_GROUP_DISPLAY[roleInfo?.group] || 'Customer';
  };

  const getRoleDisplayName = (role: string) => {
    const roleNames: Record<string, string> = {
      'superadmin': 'Super Admin',
      'system_admin': 'System Admin',
      'restaurant_owner': 'Restaurant Owner',
      'restaurant_manager': 'Restaurant Manager',
      'restaurant_staff': 'Staff',
      'inventory_manager': 'Inventory Manager',
      'customer': 'Customer'
    };
    return roleNames[role] || role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getRolePriority = (role: string) => {
    const roleInfo = ROLE_HIERARCHY[role as keyof typeof ROLE_HIERARCHY];
    return roleInfo?.level || 0;
  };

  const handleSignOut = async () => {
    await logout();
    navigate("/login");
  };

  const menuItems = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      show: true
    },
    {
      id: 'analytics',
      label: 'Advanced Analytics',
      icon: BarChart3,
      show: true
    },
    {
      id: 'business-intelligence',
      label: 'Business Intelligence',
      icon: Target,
      show: canManageUsers || user.role === 'system_admin' || user.role === 'superadmin'
    },
    {
      id: 'restaurants',
      label: 'Restaurants',
      icon: Utensils,
      show: true
    },
    {
      id: 'locations',
      label: 'Locations',
      icon: MapPin,
      show: true
    },
    {
      id: 'reservations',
      label: 'Reservations',
      icon: CalendarDays,
      show: true
    },
    {
      id: 'quick-book',
      label: 'Quick Book',
      icon: CalendarDays,
      show: user.role === 'superadmin' || user.role === 'system_admin' || user.role === 'restaurant_owner' || user.role === 'restaurant_manager',
      action: () => navigate('/restaurants')
    },
    {
      id: 'users',
      label: 'Users',
      icon: Users,
      show: canManageUsers
    },
    {
      id: 'staff',
      label: 'Staff',
      icon: StarOff,
      show: canManageStaff
    },
    {
      id: 'restaurant-owner',
      label: 'Restaurant Owner',
      icon: Utensils,
      show: user.role === 'restaurant_owner' || user.role === 'restaurant_manager' || user.role === 'system_admin' || user.role === 'superadmin'
    },
    {
      id: 'reviews',
      label: 'Reviews',
      icon: TrendingUp,
      show: user.role === 'system_admin' || user.role === 'superadmin'
    },
    {
      id: 'marketing',
      label: 'Marketing',
      icon: TrendingUp,
      show: user.role === 'system_admin' || user.role === 'superadmin'
    },
    {
      id: 'demo-payments',
      label: 'Demo Payments',
      icon: CreditCard,
      show: canCreateDemoPayments
    },
    {
      id: 'database',
      label: 'Database',
      icon: Database,
      show: canManageDatabase
    },
    {
      id: 'health',
      label: 'System Health',
      icon: Activity,
      show: true
    }
  ];

  return (
    <Sidebar className="border-r">
      <SidebarHeader className="flex flex-col items-center justify-center pt-6">
        <div className="flex flex-col items-center space-y-2 px-4 py-2">
          <Avatar className="h-12 w-12">
            <AvatarImage src="" />
            <AvatarFallback className="bg-primary text-primary-foreground">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1 text-center">
            <h2 className="text-lg font-semibold tracking-tight">
              {user.name || user.email.split('@')[0]}
            </h2>
            <div className="flex flex-col items-center space-y-1">
              <p className="text-xs text-muted-foreground">
                {getRoleDisplayName(user.role)} Account
              </p>
              <div className="flex items-center space-x-2">
                <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                  Group: {getRoleGroup(user.role)}
                </span>
                <span className="text-xs px-2 py-0.5 bg-secondary/10 text-secondary-foreground rounded-full">
                  Priority: {getRolePriority(user.role)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarMenu>
          {menuItems.filter(item => item.show).map((item) => (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                className={activeTab === item.id ? "bg-accent text-accent-foreground" : ""}
                onClick={() => (item as any).action ? (item as any).action() : onTabChange(item.id)}
              >
                <item.icon className="mr-2 h-4 w-4" />
                <span>{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        
        <Separator className="my-4" />
        
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => navigate("/restaurant-owner")}>
              <Utensils className="mr-2 h-4 w-4" />
              <span>Restaurant Owner</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => navigate("/help")}>
              <LifeBuoy className="mr-2 h-4 w-4" />
              <span>Help</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleSignOut} className="text-red-500 hover:text-red-600">
              <LogOut className="mr-2 h-4 w-4" />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter>
        <div className="flex items-center justify-between px-4 py-2">
          <div className="text-xs text-muted-foreground">
            Admin Dashboard
            <p className="text-xs">v2.0.0</p>
          </div>
          <SidebarTrigger />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};
