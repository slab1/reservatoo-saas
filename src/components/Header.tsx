
import { useState, useEffect } from 'react';
import { Menu, X, ChevronDown, ChevronRight } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { UserNav } from '@/components/UserNav';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from '@/hooks/use-auth';

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Detect roles that can access management features
  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
  const isManager = user?.role === 'manager';
  const canManageRestaurants = isAdmin || isManager;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  return (
    <header 
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-spring border-b",
        isScrolled 
          ? "bg-white/80 backdrop-blur-lg shadow-subtle border-transparent py-3" 
          : "bg-transparent border-transparent py-5"
      )}
    >
      <div className="container mx-auto px-4 md:px-6 flex items-center justify-between">
        <Link 
          to="/" 
          className="text-2xl font-display font-bold text-foreground flex items-center"
        >
          <span className="bg-primary text-white w-8 h-8 rounded-lg flex items-center justify-center mr-2">R</span>
          reservatoo
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-1">
          <NavLink to="/" active={location.pathname === "/"}>
            Home
          </NavLink>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className={cn(
                "relative px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center",
                location.pathname.includes("/restaurants") 
                  ? "text-primary" 
                  : "text-foreground/80 hover:text-foreground hover:bg-muted"
              )}>
                Restaurants
                <ChevronDown className="ml-1 h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-48">
              <DropdownMenuItem onClick={() => navigate('/restaurants')}>
                Browse Restaurants
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/restaurants/featured')}>
                Featured Restaurants
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/restaurants/nearby')}>
                Restaurants Near Me
              </DropdownMenuItem>
              {canManageRestaurants && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Management</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => navigate('/restaurant-owner')}>
                    Restaurant Dashboard
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className={cn(
                "relative px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center",
                location.pathname.includes("/chefs") || location.pathname.includes("/chef-bookings")
                  ? "text-primary" 
                  : "text-foreground/80 hover:text-foreground hover:bg-muted"
              )}>
                Private Chefs
                <ChevronDown className="ml-1 h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-48">
              <DropdownMenuItem onClick={() => navigate('/chefs-warehouse')}>
                Find a Chef
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/chef-bookings')}>
                My Chef Bookings
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          
          <NavLink to="/reservations" active={location.pathname.includes("/reservations")}>
            My Reservations
          </NavLink>
          
          {isAdmin && (
            <NavLink to="/admin" active={location.pathname.includes("/admin")}>
              Admin
            </NavLink>
          )}
          
          <NavLink to="/contact" active={location.pathname === "/contact"}>
            Contact
          </NavLink>
          
          <div className="pl-4">
            <UserNav />
          </div>
        </nav>

        {/* Mobile Menu Toggle */}
        <div className="flex items-center md:hidden">
          <div className="mr-4">
            <UserNav />
          </div>
          <button 
            className="text-foreground" 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
      
      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white absolute top-full left-0 right-0 border-t border-gray-100 shadow-md animate-fade-in">
          <div className="container mx-auto py-4 px-6 flex flex-col space-y-3">
            <MobileNavLink to="/" active={location.pathname === "/"}>
              Home
            </MobileNavLink>
            
            <div className="border-t border-gray-100 pt-2">
              <p className="px-3 py-1 text-sm font-medium text-muted-foreground">Restaurants</p>
              <MobileNavLink to="/restaurants" active={location.pathname === "/restaurants"} className="pl-5">
                Browse Restaurants
              </MobileNavLink>
              <MobileNavLink to="/restaurants/featured" active={location.pathname === "/restaurants/featured"} className="pl-5">
                Featured Restaurants
              </MobileNavLink>
              <MobileNavLink to="/restaurants/nearby" active={location.pathname === "/restaurants/nearby"} className="pl-5">
                Restaurants Near Me
              </MobileNavLink>
              
              {canManageRestaurants && (
                <MobileNavLink to="/restaurant-owner" active={location.pathname === "/restaurant-owner"} className="pl-5">
                  Restaurant Dashboard
                </MobileNavLink>
              )}
            </div>
            
            <div className="border-t border-gray-100 pt-2">
              <p className="px-3 py-1 text-sm font-medium text-muted-foreground">Private Chefs</p>
              <MobileNavLink to="/chefs-warehouse" active={location.pathname === "/chefs-warehouse"} className="pl-5">
                Find a Chef
              </MobileNavLink>
              <MobileNavLink to="/chef-bookings" active={location.pathname === "/chef-bookings"} className="pl-5">
                My Chef Bookings
              </MobileNavLink>
            </div>
            
            <MobileNavLink to="/reservations" active={location.pathname === "/reservations"}>
              My Reservations
            </MobileNavLink>
            
            {isAdmin && (
              <MobileNavLink to="/admin" active={location.pathname === "/admin"}>
                Admin Dashboard
              </MobileNavLink>
            )}
            
            <MobileNavLink to="/contact" active={location.pathname === "/contact"}>
              Contact
            </MobileNavLink>
          </div>
        </div>
      )}
    </header>
  );
}

function NavLink({ children, to, active }: { children: React.ReactNode; to: string; active: boolean }) {
  return (
    <Link
      to={to}
      className={cn(
        "relative px-3 py-2 rounded-md text-sm font-medium transition-colors",
        active 
          ? "text-primary" 
          : "text-foreground/80 hover:text-foreground hover:bg-muted"
      )}
    >
      {children}
      {active && (
        <span className="absolute bottom-0 left-0 right-0 mx-auto w-8 h-0.5 bg-primary rounded-full" />
      )}
    </Link>
  );
}

function MobileNavLink({ children, to, active, className = '' }: { 
  children: React.ReactNode; 
  to: string; 
  active: boolean;
  className?: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "px-3 py-2 text-base rounded-md flex items-center",
        active 
          ? "text-primary font-medium bg-accent/50" 
          : "text-foreground hover:bg-muted",
        className
      )}
    >
      {active && <ChevronRight className="mr-1 h-4 w-4 text-primary" />}
      {children}
    </Link>
  );
}
