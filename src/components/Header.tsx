
import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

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
          <NavLink to="/restaurants" active={location.pathname.includes("/restaurants")}>
            Restaurants
          </NavLink>
          <NavLink to="/about" active={location.pathname === "/about"}>
            About
          </NavLink>
          <NavLink to="/contact" active={location.pathname === "/contact"}>
            Contact
          </NavLink>
          
          <div className="pl-2">
            <Button asChild size="sm">
              <Link to="/">Partner with us</Link>
            </Button>
          </div>
        </nav>

        {/* Mobile Menu Toggle */}
        <button 
          className="md:hidden text-foreground" 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
      
      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white absolute top-full left-0 right-0 border-t border-gray-100 shadow-md animate-fade-in">
          <div className="container mx-auto py-4 px-6 flex flex-col space-y-3">
            <MobileNavLink to="/" active={location.pathname === "/"}>
              Home
            </MobileNavLink>
            <MobileNavLink to="/restaurants" active={location.pathname.includes("/restaurants")}>
              Restaurants
            </MobileNavLink>
            <MobileNavLink to="/about" active={location.pathname === "/about"}>
              About
            </MobileNavLink>
            <MobileNavLink to="/contact" active={location.pathname === "/contact"}>
              Contact
            </MobileNavLink>
            <div className="pt-2">
              <Button asChild className="w-full justify-center">
                <Link to="/">Partner with us</Link>
              </Button>
            </div>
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

function MobileNavLink({ children, to, active }: { children: React.ReactNode; to: string; active: boolean }) {
  return (
    <Link
      to={to}
      className={cn(
        "px-3 py-2 text-base rounded-md",
        active 
          ? "text-primary font-medium bg-accent/50" 
          : "text-foreground hover:bg-muted"
      )}
    >
      {children}
    </Link>
  );
}
