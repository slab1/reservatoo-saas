
import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarTrigger,
  SidebarInset
} from "@/components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage
} from "@/components/ui/breadcrumb";
import { OverviewTab } from "@/components/restaurant-owner/OverviewTab";
import { MenuTab } from "@/components/restaurant-owner/MenuTab";
import { PaymentsTab } from "@/components/restaurant-owner/PaymentsTab";
import { RestaurantCustomizer } from "@/components/restaurant-owner/RestaurantCustomizer";
import { WaitlistManagement } from "@/components/restaurant-owner/WaitlistManagement";
import { RestaurantSelector } from "@/components/restaurant-owner/RestaurantSelector";
import { useAuth } from "@/hooks/use-auth";
import { Restaurant } from "@/api/types";
import restaurantApi from "@/api/restaurant";
import { toast } from "sonner";
import { useDashboardData } from "@/components/restaurant-owner/useDashboardData";
import {
  CalendarDays,
  ChevronRight,
  CreditCard,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu as MenuIcon,
  Settings,
  Users,
  Utensils,
  Clock,
  AlertCircle
} from "lucide-react";

export default function RestaurantOwner() {
  // Get tab from URL query param
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const initialTab = searchParams.get('tab') || "overview";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [userRestaurants, setUserRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const { restaurants, reservations, totalReservations, pendingReservations, totalLocations, isLoading } = useDashboardData(user);

  useEffect(() => {
    const fetchRestaurants = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        const allRestaurants: Restaurant[] = await restaurantApi.getAll() as Restaurant[];
        let ownedRestaurants: Restaurant[] = [];
        
        // If superadmin or admin, show all restaurants
        if (user.role === 'superadmin' || user.role === 'admin') {
          ownedRestaurants = allRestaurants;
        }
        // If manager, only show restaurants where user is the admin
        else if (user.role === 'manager') {
          ownedRestaurants = allRestaurants.filter(restaurant => 
            restaurant.admin_id === user.id
          );
        }
        
        setUserRestaurants(ownedRestaurants);
        
        // Set the first restaurant as selected by default
        if (ownedRestaurants.length > 0 && !selectedRestaurantId) {
          setSelectedRestaurantId(ownedRestaurants[0].id);
        }
      } catch (error) {
        console.error("Error fetching restaurants:", error);
        toast.error("Failed to load your restaurants");
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurants();
  }, [user, selectedRestaurantId]);

  // Update URL when tab changes
  useEffect(() => {
    if (activeTab !== "overview") {
      setSearchParams({ tab: activeTab });
    } else {
      setSearchParams({});
    }
  }, [activeTab, setSearchParams]);

  // Update active tab when URL changes
  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl) {
      setActiveTab(tabFromUrl);
    } else {
      setActiveTab("overview");
    }
  }, [searchParams]);

  // Redirect if not authorized
  if (!user || (user.role !== 'admin' && user.role !== 'manager' && user.role !== 'superadmin')) {
    return (
      <div className="container mx-auto py-10">
        <Card>
          <CardHeader>
            <CardTitle>Restaurant Owner Dashboard</CardTitle>
            <CardDescription>
              Please log in with appropriate permissions to access your restaurant dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-8 space-y-4">
            <AlertCircle className="h-12 w-12 text-muted-foreground" />
            <div className="text-center">
              <h3 className="text-lg font-semibold">Access Denied</h3>
              <p className="text-muted-foreground mt-1">You don't have permission to view this page.</p>
            </div>
            <div className="flex gap-3 mt-4">
              <Button variant="outline" onClick={() => navigate('/')}>
                <Home className="mr-2 h-4 w-4" />
                Go to Homepage
              </Button>
              <Button onClick={() => navigate('/login')}>
                Sign In with Different Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Create a restaurant object for components that expect a restaurant prop
  const selectedRestaurant = userRestaurants.find(r => r.id === selectedRestaurantId) || null;
  
  // Get user's initials for avatar
  const getInitials = () => {
    if (!user) return "U";
    const nameParts = user.email.split('@')[0].split('.');
    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase();
    }
    return user.email.substring(0, 2).toUpperCase();
  };

  // Fix for the signOut method - now using direct navigation instead
  const handleSignOut = () => {
    // Navigate to login page
    navigate("/login");
  };
  
  // Handle tab change
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full">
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
                  onClick={() => handleTabChange("overview")}
                >
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  <span>Overview</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "menu" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => handleTabChange("menu")}
                >
                  <MenuIcon className="mr-2 h-4 w-4" />
                  <span>Menu</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "waitlist" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => handleTabChange("waitlist")}
                >
                  <Clock className="mr-2 h-4 w-4" />
                  <span>Waitlist</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "reservations" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => handleTabChange("reservations")}
                >
                  <CalendarDays className="mr-2 h-4 w-4" />
                  <span>Reservations</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "payments" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => handleTabChange("payments")}
                >
                  <CreditCard className="mr-2 h-4 w-4" />
                  <span>Payments</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              
              <SidebarMenuItem>
                <SidebarMenuButton
                  className={activeTab === "settings" ? "bg-accent text-accent-foreground" : ""}
                  onClick={() => handleTabChange("settings")}
                >
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            
            <Separator className="my-4" />
            
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => navigate("/admin")}
                >
                  <Users className="mr-2 h-4 w-4" />
                  <span>Admin Panel</span>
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
                Restaurant Dashboard
                <p className="text-xs">v1.0.0</p>
              </div>
              <SidebarTrigger />
            </div>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="flex-1 overflow-auto">
          <div className="container py-6 md:py-10">
            {/* Breadcrumb navigation */}
            <Breadcrumb className="mb-6">
              <BreadcrumbItem>
                <BreadcrumbLink to="/">Home</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbItem>
                <BreadcrumbLink to="/restaurant-owner">Restaurant Dashboard</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbItem>
                <BreadcrumbPage>{activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</BreadcrumbPage>
              </BreadcrumbItem>
            </Breadcrumb>
            
            <div className="mb-10">
              <div className="flex flex-col space-y-2">
                <div className="flex justify-between items-start flex-col sm:flex-row gap-4">
                  <h1 className="text-3xl font-bold tracking-tight">Restaurant Management</h1>
                  
                  {userRestaurants.length > 0 && (
                    <RestaurantSelector
                      restaurants={userRestaurants}
                      selectedRestaurantId={selectedRestaurantId}
                      onRestaurantChange={setSelectedRestaurantId}
                    />
                  )}
                </div>
                <p className="text-muted-foreground">
                  {activeTab === "overview" 
                    ? "Here's what's happening with your restaurants today." 
                    : activeTab === "menu" 
                    ? "Manage your restaurant's menu items and categories."
                    : activeTab === "waitlist"
                    ? "Manage your restaurant's waitlist and customer queue."
                    : activeTab === "reservations"
                    ? "View and manage upcoming and past reservations."
                    : activeTab === "payments"
                    ? "Review payments and transaction history."
                    : "Configure your restaurant's settings and preferences."}
                </p>
              </div>
            </div>

            {/* Content area for the different tabs */}
            {activeTab === "overview" && (
              loading || isLoading ? (
                <div className="space-y-3">
                  <Card className="animate-pulse">
                    <CardHeader>
                      <div className="h-7 w-1/3 bg-muted rounded"></div>
                      <div className="h-4 w-1/2 bg-muted rounded"></div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-32 bg-muted rounded"></div>
                    </CardContent>
                  </Card>
                </div>
              ) : userRestaurants.length === 0 ? (
                <Card>
                  <CardHeader>
                    <CardTitle>No Restaurants Found</CardTitle>
                    <CardDescription>
                      {user.role === 'superadmin' || user.role === 'admin' 
                        ? "No restaurants have been created yet. You can create one from the admin dashboard."
                        : "You don't have any restaurants yet. Create one to get started."}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="mb-4">Use the restaurant creation form to add your first restaurant.</p>
                    <Button onClick={() => navigate("/admin?tab=restaurants")}>
                      <Utensils className="mr-2 h-4 w-4" />
                      Go to Restaurant Management
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <OverviewTab 
                  restaurants={userRestaurants}
                  totalLocations={totalLocations}
                  totalReservations={totalReservations}
                  pendingReservations={pendingReservations}
                  reservations={reservations}
                  onTabChange={handleTabChange}
                />
              )
            )}
            
            {activeTab === "menu" && (
              <MenuTab restaurants={userRestaurants} />
            )}

            {activeTab === "waitlist" && (
              <WaitlistManagement restaurantId={selectedRestaurantId} />
            )}

            {activeTab === "reservations" && (
              <Card>
                <CardHeader>
                  <CardTitle>Reservations Management</CardTitle>
                  <CardDescription>View and manage all your restaurant reservations</CardDescription>
                </CardHeader>
                <CardContent>
                  <p>Reservation management functionality will be implemented in the next phase.</p>
                </CardContent>
              </Card>
            )}

            {activeTab === "payments" && (
              <PaymentsTab restaurantId={selectedRestaurantId} />
            )}

            {activeTab === "settings" && (
              <RestaurantCustomizer restaurantId={selectedRestaurantId} />
            )}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
