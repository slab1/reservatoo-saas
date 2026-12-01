import React, { useState, useMemo } from 'react';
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
  Star,
  Utensils,
  CalendarDays,
  MapPin,
  CreditCard,
  LogOut,
  LifeBuoy,
  Database,
  Activity,
  BarChart3,
  TrendingUp,
  Settings,
  Search,
  Megaphone,
  History,
  ShieldCheck,
  Terminal,
  Store,
  Zap,
  Gift,
  Wallet,
  UsersRound,
  ChevronDown,
  Inbox,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SystemStatusIndicator } from "@/components/common/SystemStatusIndicator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

interface AdminSidebarProps {
  user: {
    id: string;
    email: string;
    name?: string;
    role: string;
    avatar_url?: string;
    phone?: string;
    address?: string;
  };
  activeTab: string;
  onTabChange: (tab: string) => void;
  canManageUsers: boolean;
  canManageOwners: boolean;
  canCreateDemoPayments: boolean;
  canManageDatabase: boolean;
  canManageStaff: boolean;
  isRestaurantOwner?: boolean;
  unreadMessages?: number;
}

type MenuItem = {
  id: string;
  label: string;
  icon: React.ElementType;
  show: boolean;
  badge?: number;
  action?: () => void;
  isExternal?: boolean;
};

type MenuGroup = {
  label: string;
  items: MenuItem[];
};

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  user,
  activeTab,
  onTabChange,
  canManageUsers,
  canManageOwners,
  canCreateDemoPayments,
  canManageDatabase,
  canManageStaff,
  isRestaurantOwner = false,
  unreadMessages = 0,
}) => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Overview: true,
    Operations: true,
    Business: true,
    Platform: true,
  });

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

  const menuGroups: MenuGroup[] = useMemo(() => [
    {
      label: "Overview",
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard, show: true },
        { id: 'analytics', label: 'Advanced Analytics', icon: BarChart3, show: true },
        { id: 'business-intelligence', label: 'Business Intelligence', icon: TrendingUp, show: canManageUsers || user.role === 'system_admin' || user.role === 'superadmin' },
        { id: 'health', label: 'System Health', icon: Activity, show: true },
      ]
    },
    {
      label: "Operations",
      items: [
        { id: 'restaurants', label: 'Restaurants', icon: Utensils, show: true },
        { id: 'locations', label: 'Locations', icon: MapPin, show: true },
        { id: 'reservations', label: 'Reservations', icon: CalendarDays, show: true },
        {
          id: 'quick-book',
          label: 'Quick Book',
          icon: Zap,
          show: user.role === 'superadmin' || user.role === 'system_admin' || user.role === 'restaurant_owner' || user.role === 'restaurant_manager',
          action: () => navigate('/restaurants'),
          isExternal: true,
        },
        { id: 'reviews', label: 'Reviews', icon: Star, show: user.role === 'system_admin' || user.role === 'superadmin' },
        { id: 'messages', label: 'Messages', icon: Inbox, show: user.role === 'system_admin' || user.role === 'superadmin', badge: unreadMessages },
        { id: 'staff', label: 'Staff', icon: UsersRound, show: canManageStaff },
        { id: 'restaurant-owner', label: 'Owner Dashboard', icon: Store, show: isRestaurantOwner },
      ]
    },
    {
      label: "Business",
      items: [
        { id: 'users', label: 'Users', icon: Users, show: canManageUsers },
        { id: 'owners', label: 'Restaurant Owners', icon: UsersRound, show: canManageOwners },
        { id: 'marketing', label: 'Marketing', icon: Megaphone, show: user.role === 'system_admin' || user.role === 'superadmin' },
        { id: 'loyalty', label: 'Loyalty', icon: Gift, show: user.role === 'system_admin' || user.role === 'superadmin' },
        { id: 'subscriptions', label: 'Subscriptions', icon: Wallet, show: user.role === 'superadmin' || user.role === 'system_admin' },
        { id: 'demo-payments', label: 'Demo Payments', icon: CreditCard, show: canCreateDemoPayments },
      ]
    },
    {
      label: "Platform",
      items: [
        { id: 'audit-logs', label: 'Audit Logs', icon: History, show: canManageDatabase },
        { id: 'database', label: 'Database Manager', icon: Database, show: user.role === 'superadmin' || user.role === 'system_admin' },
        { id: 'system-config', label: 'System Config', icon: Settings, show: user.role === 'superadmin' || user.role === 'system_admin' },
        { id: 'developer', label: 'Developer', icon: Terminal, show: user.role === 'superadmin' || user.role === 'system_admin' },
        { id: 'testing-panel', label: 'Testing Panel', icon: ShieldCheck, show: user.role === 'superadmin' || user.role === 'system_admin' },
      ]
    }
  ], [canManageUsers, canManageOwners, canManageDatabase, canManageStaff, canCreateDemoPayments, isRestaurantOwner, user.role, navigate, unreadMessages]);

  const filteredGroups = useMemo(() => {
    return menuGroups.map(group => ({
      ...group,
      items: group.items.filter(item =>
        item.show &&
        (searchTerm === "" || item.label.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    })).filter(group => group.items.length > 0);
  }, [menuGroups, searchTerm]);

  const toggleGroup = (label: string) => {
    setOpenGroups(prev => ({ ...prev, [label]: !prev[label] }));
  };

  // When searching, auto-expand groups that have matches
  const isGroupOpen = (label: string) => {
    if (searchTerm !== "") return true;
    return openGroups[label] ?? true;
  };

  return (
    <Sidebar className="border-r bg-sidebar">
      <SidebarHeader className="flex flex-col items-center justify-center pt-6 space-y-4">
        <div className="flex flex-col items-center space-y-2 px-4 py-2">
          <Avatar className="h-12 w-12 border-2 border-primary/20">
            <AvatarImage src={user.avatar_url || ''} alt={`${user.name || user.email} avatar`} />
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
                <span className="text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded-full">
                  Priority: {getRolePriority(user.role)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full px-4 relative">
          <Label htmlFor="admin-sidebar-search" className="sr-only">Search tools</Label>
          <Search className="absolute left-6 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" aria-hidden="true" />
          <Input
            id="admin-sidebar-search"
            placeholder="Search tools..."
            className="pl-8 h-9 bg-background"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search admin tools"
          />
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {filteredGroups.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-muted-foreground">No tools match “{searchTerm}”</p>
            <button
              onClick={() => setSearchTerm("")}
              className="mt-2 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            >
              Clear search
            </button>
          </div>
        ) : (
          filteredGroups.map((group) => (
            <Collapsible
              key={group.label}
              open={isGroupOpen(group.label)}
              onOpenChange={() => toggleGroup(group.label)}
              className="py-1"
            >
              <CollapsibleTrigger
                className="flex w-full items-center justify-between px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground rounded-md hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors"
                aria-label={`${group.label} section, ${isGroupOpen(group.label) ? 'expanded' : 'collapsed'}`}
              >
                <span>{group.label}</span>
                <span className="flex items-center gap-2">
                  <span className="text-[10px] font-normal bg-muted px-1.5 py-0.5 rounded-full min-w-5 text-center">
                    {group.items.length}
                  </span>
                  <ChevronDown
                    className={cn("h-3.5 w-3.5 transition-transform duration-200", isGroupOpen(group.label) && "rotate-180")}
                    aria-hidden="true"
                  />
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0">
                <SidebarMenu className="mt-1">
                  {group.items.map((item) => {
                    const isActive = activeTab === item.id && !item.isExternal;
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          isActive={isActive}
                          aria-current={isActive ? "page" : undefined}
                          aria-label={item.isExternal ? `${item.label} (opens restaurant discovery)` : item.label}
                          className={cn(
                            "w-full justify-start gap-2 min-h-[36px]",
                            isActive && "bg-accent text-accent-foreground font-medium",
                            item.isExternal && "text-muted-foreground hover:text-foreground"
                          )}
                          onClick={() => (item.action ? item.action() : onTabChange(item.id))}
                          tooltip={item.label}
                        >
                          <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="flex-1 truncate text-sm">{item.label}</span>
                          {!!item.badge && item.badge > 0 && (
                            <span className="ml-auto text-[10px] font-semibold bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full min-w-5 text-center" aria-label={`${item.badge} unread`}>
                              {item.badge}
                            </span>
                          )}
                          {item.isExternal && (
                            <span className="ml-auto text-[10px] font-medium uppercase tracking-wide bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                              External
                            </span>
                          )}
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </CollapsibleContent>
              <Separator className="mt-2 bg-sidebar-border" />
            </Collapsible>
          ))
        )}
      </SidebarContent>

      <SidebarFooter>
        <div className="px-4 pt-2">
          <SystemStatusIndicator />
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => navigate("/help")} aria-label="Help and Support">
              <LifeBuoy className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>Help & Support</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleSignOut} className="text-destructive hover:text-destructive" aria-label="Sign out">
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="flex items-center justify-between px-4 py-2 mt-2">
          <div className="text-xs text-muted-foreground">
            Admin Dashboard
            <p className="text-[10px]">v2.1.0 • Enterprise</p>
          </div>
          <SidebarTrigger aria-label="Toggle sidebar" />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
};
