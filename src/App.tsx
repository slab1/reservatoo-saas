
<<<<<<< HEAD
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/hooks/use-auth';
import { UserNav } from '@/components/UserNav';
import Index from '@/pages/Index';
import Restaurants from '@/pages/Restaurants';
import RestaurantDetail from '@/pages/RestaurantDetails';
import Login from '@/pages/Login';
import SignUp from '@/pages/SignUp';
import ResetPassword from '@/pages/ResetPassword';
import Profile from '@/pages/Profile';
import Reservations from '@/pages/Reservations';
import Admin from '@/pages/Admin';
import RestaurantOwner from '@/pages/RestaurantOwner';
import ChefBookings from '@/pages/ChefBookings';
import ChefsWarehouse from '@/pages/ChefsWarehouse';
import DatabaseSetup from '@/pages/DatabaseSetup';
import AuthSetup from '@/pages/AuthSetup';
import PaymentSetup from '@/pages/PaymentSetup';
import ProductionReady from '@/pages/ProductionReady';
=======
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AuthProvider } from "@/hooks/use-auth";
import { NotificationCenter } from '@/components/notifications/NotificationCenter';
import { useRealtimeNotifications } from '@/hooks/use-realtime-notifications';
import { PWAInstallPrompt } from '@/components/pwa/PWAInstallPrompt';
import { OfflineIndicator } from '@/components/pwa/OfflineIndicator';
>>>>>>> 265251d7dbb5fed87bfd0fad9267c82b247cbb90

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

function App() {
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
    switch (realtimeType) {
      case 'reservation_confirmed':
        return 'success';
      case 'reservation_cancelled':
        return 'warning';
      case 'table_ready':
        return 'success';
      case 'special_offer':
        return 'info';
      case 'review_response':
        return 'info';
      default:
        return 'info';
    }
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
<<<<<<< HEAD
          <div className="min-h-screen bg-background">
            <UserNav />
            <main>
=======
          <div className="min-h-screen flex flex-col">
            <Header
              notificationCenter={
                <NotificationCenter
                  notifications={mappedNotifications}
                  onMarkAsRead={markAsRead}
                  onMarkAllAsRead={markAllAsRead}
                  onDismiss={handleDismissNotification}
                />
              }
            />
            <main className="flex-1">
>>>>>>> 265251d7dbb5fed87bfd0fad9267c82b247cbb90
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<SignUp />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/restaurants" element={<Restaurants />} />
                <Route path="/restaurants/enhanced" element={<EnhancedRestaurants />} />
                <Route path="/restaurants/featured" element={<FeaturedRestaurants />} />
                <Route path="/restaurants/nearby" element={<NearbyRestaurants />} />
                <Route path="/restaurants/:id" element={<RestaurantDetails />} />
                <Route path="/booking/:restaurantId" element={<Booking />} />
                <Route path="/booking-confirmed" element={<BookingConfirmed />} />
                <Route path="/reservations" element={<Reservations />} />
                <Route path="/reservation/:id" element={<ReservationDetails />} />
                <Route path="/chef-bookings" element={<ChefBookings />} />
                <Route path="/chef-booking/:id" element={<ChefBookingDetails />} />
                <Route path="/chefs-warehouse" element={<ChefsWarehouse />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/restaurant-owner" element={<RestaurantOwner />} />
                <Route path="/database-setup" element={<DatabaseSetup />} />
                <Route path="/help" element={<Help />} />
                <Route path="/partner" element={<Partner />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/case-studies" element={<CaseStudies />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/cookies" element={<CookiePolicy />} />
                <Route path="/accessibility" element={<Accessibility />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
            <PWAInstallPrompt />
            <OfflineIndicator />
          </div>
          <Toaster />
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
