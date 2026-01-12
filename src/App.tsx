import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AuthProvider } from "@/hooks/use-auth";
import { PaymentProvider } from "@/components/payment/PaymentProvider";
import { NotificationCenter } from '@/components/notifications/NotificationCenter';
import { useRealtimeNotifications } from '@/hooks/use-realtime-notifications';
import { PWAInstallPrompt } from '@/components/pwa/PWAInstallPrompt';
import { OfflineIndicator } from '@/components/pwa/OfflineIndicator';

// Import pages
import Index from "@/pages/Index";
import About from "@/pages/About";
import Contact from "@/pages/Contact";
import Login from "@/pages/Login";
import SignUp from "@/pages/SignUp";
import VerifyEmail from "@/pages/VerifyEmail";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import Profile from "@/pages/Profile";
import Restaurants from "@/pages/Restaurants";
import RestaurantDetails from "@/pages/RestaurantDetails";
import Booking from "@/pages/Booking";
import BookingConfirmed from "@/pages/BookingConfirmed";
import Reservations from "@/pages/Reservations";
import ReservationDetails from "@/pages/ReservationDetails";
import Admin from "@/pages/Admin";
import RestaurantOwner from "@/pages/RestaurantOwner";
import NotFound from "@/pages/NotFound";
import DatabaseSetup from "@/pages/DatabaseSetup";
import FeaturedRestaurants from "@/pages/FeaturedRestaurants";
import NearbyRestaurants from "@/pages/NearbyRestaurants";
import EnhancedRestaurants from "@/pages/EnhancedRestaurants";
import EnhancedFavorites from "@/pages/EnhancedFavorites";
import RestaurantComparison from "@/pages/RestaurantComparison";
import Help from "@/pages/Help";
import Partner from "@/pages/Partner";
import Pricing from "@/pages/Pricing";
import CaseStudies from "@/pages/CaseStudies";
import TermsOfService from "@/pages/TermsOfService";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import CookiePolicy from "@/pages/CookiePolicy";
import Accessibility from "@/pages/Accessibility";
import Favorites from "@/pages/Favorites";
import ChefBookings from "@/pages/ChefBookings";
import ChefBookingDetails from "@/pages/ChefBookingDetails";
import ChefsWarehouse from "@/pages/ChefsWarehouse";
import StaffPage from "@/pages/StaffPage";
import StaffDashboard from "@/pages/StaffDashboard";
import Inventory from "@/pages/Inventory";
import Loyalty from "@/pages/Loyalty";
import Partnership from "./pages/Partnership";
import MarketingHub from "./pages/MarketingHub";
import PaymentSetup from "@/pages/PaymentSetup";
import PaymentSuccess from "@/pages/PaymentSuccess";
import ProductionReady from "@/pages/ProductionReady";
import Features from "@/pages/Features";
import RestaurantRegistration from "@/pages/RestaurantRegistration";
import AuthSetup from "@/pages/AuthSetup";
import EnhancedDashboard from "@/pages/EnhancedDashboard";
import SeedDemoData from "@/pages/SeedDemoData";
// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000,   // 10 minutes
      retry: 2,
      retryDelay: 1000,
    },
  },
});

function AppContent() {
  const location = useLocation();
  const {
    notifications,
    markAsRead,
    markAllAsRead,
  } = useRealtimeNotifications();

  const handleDismissNotification = (id: string) => {
    markAsRead(id);
  };

  // Map RealtimeNotification to the expected Notification type
  const mappedNotifications = notifications.map(notification => ({
    id: notification.id,
    type: getNotificationType(notification.type),
    title: notification.title,
    message: notification.message,
    timestamp: notification.timestamp,
    read: notification.read
  }));

  function getNotificationType(realtimeType: string): 'success' | 'warning' | 'info' | 'error' {
    const typeMap: Record<string, 'success' | 'warning' | 'info' | 'error'> = {
      reservation_confirmed: 'success',
      reservation_cancelled: 'warning',
      table_ready: 'success',
      special_offer: 'info',
      review_response: 'info',
    };
    return typeMap[realtimeType] || 'info';
  }

  // Hide header on admin pages since they have their own sidebar layout
  const hideHeader = location.pathname.startsWith('/admin') ||
                    location.pathname.startsWith('/restaurant-owner') ||
                    location.pathname.startsWith('/staff-dashboard');

  return (
    <div className="flex flex-col min-h-screen bg-background">
      {!hideHeader && <Header />}
      <main className="flex-grow">
        <Routes>
          {/* Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          {/* Main Routes */}
          <Route path="/" element={<Index />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/loyalty" element={<Loyalty />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/favorites" element={<EnhancedFavorites />} />

          {/* Restaurant Routes */}
          <Route path="/restaurants" element={<EnhancedRestaurants />} />
          <Route path="/restaurants/enhanced" element={<EnhancedRestaurants />} />
          <Route path="/restaurants/featured" element={<FeaturedRestaurants />} />
          <Route path="/restaurants/nearby" element={<NearbyRestaurants />} />
          <Route path="/restaurants/compare" element={<RestaurantComparison />} />
          <Route path="/restaurants/:id" element={<RestaurantDetails />} />

          {/* Booking Routes */}
          <Route path="/booking/:restaurantId" element={<Booking />} />
          <Route path="/booking-confirmed" element={<BookingConfirmed />} />
          <Route path="/reservations" element={<Reservations />} />
          <Route path="/reservation/:id" element={<ReservationDetails />} />
          <Route path="/chef-bookings" element={<ChefBookings />} />
          <Route path="/chef-booking/:id" element={<ChefBookingDetails />} />
          <Route path="/chefs-warehouse" element={<ChefsWarehouse />} />

          {/* Staff Management */}
          <Route path="/staff" element={<StaffPage />} />
          <Route path="/staff-dashboard" element={<StaffDashboard />} />
          <Route path="/marketing-hub" element= {<MarketingHub />} />

          {/* Inventory Management */}
          <Route path="/inventory" element={<Inventory />} />

          {/* Admin Routes */}
          <Route path="/admin" element={<Admin />} />
          <Route path="/restaurant-owner" element={<RestaurantOwner />} />
          <Route path="/database-setup" element={<DatabaseSetup />} />
          <Route path="/seed-demo-data" element={<SeedDemoData />} />

          {/* Partnership Routes */}
          <Route path="/partnership" element={<Partnership />} />

          {/* Payment Routes */}
          <Route path="/payment-setup" element={<PaymentSetup />} />
          <Route path="/payment-success" element={<PaymentSuccess />} />

          {/* Setup Routes */}
          <Route path="/auth-setup" element={<AuthSetup />} />
          <Route path="/production-ready" element={<ProductionReady />} />
          <Route path="/restaurant-registration" element={<RestaurantRegistration />} />

          {/* Enhanced Features */}
          <Route path="/enhanced-dashboard" element={<EnhancedDashboard />} />

          {/* Info Pages */}
          <Route path="/help" element={<Help />} />
          <Route path="/partner" element={<Partner />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/features" element={<Features />} />
          <Route path="/case-studies" element={<CaseStudies />} />

          {/* Legal Routes */}
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/cookies" element={<CookiePolicy />} />
          <Route path="/accessibility" element={<Accessibility />} />

          {/* 404 Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {!hideHeader && <Footer />}
      {!hideHeader && (
        <NotificationCenter
          notifications={mappedNotifications}
          onDismiss={handleDismissNotification}
          onMarkAsRead={markAsRead}
          onMarkAllAsRead={markAllAsRead}
          onClearAll={markAllAsRead}
        />
      )}
      <PWAInstallPrompt />
      <OfflineIndicator />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <PaymentProvider>
          <Router>
            <AppContent />
            <Toaster />
          </Router>
        </PaymentProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
