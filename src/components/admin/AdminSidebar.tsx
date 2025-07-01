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
import {
  LayoutDashboard,
  Users,
  Utensils,
  CalendarDays,
  MapPin,
  CreditCard,
  LogOut,
  LifeBuoy,
  Settings,
  Database
} from "lucide-react";

interface AdminSidebarProps {
  user: {
    id: string;
    email: string;
    name: string;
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
  isRestaurantOwner?: boolean;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  user,
  activeTab,
  onTabChange,
  canManageUsers,
  canCreateDemoPayments,
  canManageDatabase,
  canManageStaff,
  isRestaurantOwner
}) => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  
  // Get user's initials for avatar
  const getInitials = () => {
    if (!user) return "U";
    const nameParts = user.email.split('@')[0].split('.');
    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase();
    }
    return user.email.substring(0, 2).toUpperCase();
  };

  // Use the logout method from useAuth
  const handleSignOut = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <Sidebar>
      <SidebarHeader className="flex flex-col items-center justify-center pt-6">
        <div className="flex flex-col items-center space-y-2 px-4 py-2">
          <Avatar className="h-12 w-12">
            <AvatarImage src="" />
            <AvatarFallback className="bg-primary text-primary-foreground">{getInitials()}</AvatarFallback>
          </Avatar>
          <div className="space-y-1 text-center">
            <h2 className="text-lg font-semibold tracking-tight">
              {user.email.split('@')[0]}
            </h2>
            <p className="text-xs text-muted-foreground capitalize">
              {user.role} Account
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className={activeTab === "overview" ? "bg-accent text-accent-foreground" : ""}
              onClick={() => onTabChange("overview")}
            >
              <LayoutDashboard className="mr-2 h-4 w-4" />
              <span>Overview</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton
              className={activeTab === "restaurants" ? "bg-accent text-accent-foreground" : ""}
              onClick={() => onTabChange("restaurants")}
            >
              <Utensils className="mr-2 h-4 w-4" />
              <span>Restaurants</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton
              className={activeTab === "locations" ? "bg-accent text-accent-foreground" : ""}
              onClick={() => onTabChange("locations")}
            >
              <MapPin className="mr-2 h-4 w-4" />
              <span>Locations</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton
              className={activeTab === "reservations" ? "bg-accent text-accent-foreground" : ""}
              onClick={() => onTabChange("reservations")}
            >
              <CalendarDays className="mr-2 h-4 w-4" />
              <span>Reservations</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          {canManageUsers && (
            <SidebarMenuItem>
              <SidebarMenuButton
                className={activeTab === "users" ? "bg-accent text-accent-foreground" : ""}
                onClick={() => onTabChange("users")}
              >
                <Users className="mr-2 h-4 w-4" />
                <span>Users</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          
          {canCreateDemoPayments && (
            <SidebarMenuItem>
              <SidebarMenuButton
                className={activeTab === "payments" ? "bg-accent text-accent-foreground" : ""}
                onClick={() => onTabChange("payments")}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                <span>Payments</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          
          {canManageDatabase && (
            <SidebarMenuItem>
              <SidebarMenuButton
                className={activeTab === "database" ? "bg-accent text-accent-foreground" : ""}
                onClick={() => onTabChange("database")}
              >
                <Database className="mr-2 h-4 w-4" />
                <span>Database</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
          
          {canManageStaff && (
            <>
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "staff-dashboard" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => onTabChange("staff-dashboard")}
                >
                  <Users className="mr-2 h-4 w-4" />
                  <span>Staff Dashboard</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "staff" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => onTabChange("staff")}
                >
                  <Users className="mr-2 h-4 w-4" />
                  <span>Staff Management</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </>
          )}
          
          {isRestaurantOwner && (
            <SidebarMenuItem>
              <SidebarMenuButton
                className={activeTab === "restaurant-owner" ? "bg-accent text-accent-foreground" : ""}
                onClick={() => onTabChange("restaurant-owner")}
              >
                <Utensils className="mr-2 h-4 w-4" />
                <span>Restaurant Owner</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}
        </SidebarMenu>
        
        <Separator className="my-4" />
        
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => navigate("/restaurant-owner")}
            >
              <Utensils className="mr-2 h-4 w-4" />
              <span>Restaurant Owner</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => navigate("/help")}
            >
              <LifeBuoy className="mr-2 h-4 w-4" />
              <span>Help</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleSignOut}
            >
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
            <p className="text-xs">v1.0.0</p>
          </div>
          <SidebarTrigger />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};
