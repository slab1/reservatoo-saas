import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { forwardRef, useEffect, lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AuthProvider } from "@/providers/AuthProvider";
import { NotificationProvider } from "@/providers/NotificationProvider";
import { PaymentProvider } from "@/components/payment/PaymentProvider";
import NotificationSystem from '@/components/notifications/NotificationSystem';
import { PWAInstallPrompt } from '@/components/pwa/PWAInstallPrompt';
import { OfflineIndicator } from '@/components/pwa/OfflineIndicator';
import { initGA, logPageView } from "@/utils/analytics";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { ThemeProvider } from "next-themes";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PublicOnlyRoute } from "@/components/auth/PublicOnlyRoute";
import { GlobalErrorBoundary } from "@/components/ErrorBoundary/GlobalErrorBoundary";

// Critical pages - eagerly loaded for fast initial render
import Index from "@/pages/Index";
import Login from "@/pages/Login";
import SignUp from "@/pages/SignUp";
import Restaurants from "@/pages/Restaurants";
import RestaurantDetails from "@/pages/RestaurantDetails";

// Lazy-loaded pages
const About = lazy(() => import("@/pages/About"));
const Contact = lazy(() => import("@/pages/Contact"));
const VerifyEmail = lazy(() => import("@/pages/VerifyEmail"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword"));
const Profile = lazy(() => import("@/pages/Profile"));
const Booking = lazy(() => import("@/pages/Booking"));
const BookingConfirmed = lazy(() => import("@/pages/BookingConfirmed"));
const Reservations = lazy(() => import("@/pages/Reservations"));
const ReservationDetails = lazy(() => import("@/pages/ReservationDetails"));
const Admin = lazy(() => import("@/pages/Admin"));
const RestaurantOwner = lazy(() => import("@/pages/RestaurantOwner"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const DatabaseSetup = lazy(() => import("@/pages/DatabaseSetup"));
const FeaturedRestaurants = lazy(() => import("@/pages/FeaturedRestaurants"));
const NearbyRestaurants = lazy(() => import("@/pages/NearbyRestaurants"));
const Favorites = lazy(() => import("@/pages/Favorites"));
const RestaurantComparison = lazy(() => import("@/pages/RestaurantComparison"));
const Help = lazy(() => import("@/pages/Help"));
const Partner = lazy(() => import("@/pages/Partner"));
const Pricing = lazy(() => import("@/pages/Pricing"));
const CaseStudies = lazy(() => import("@/pages/CaseStudies"));
const TermsOfService = lazy(() => import("@/pages/TermsOfService"));
const PrivacyPolicy = lazy(() => import("@/pages/PrivacyPolicy"));
const CookiePolicy = lazy(() => import("@/pages/CookiePolicy"));
const Accessibility = lazy(() => import("@/pages/Accessibility"));
const ChefBookings = lazy(() => import("@/pages/ChefBookings"));
const ChefBookingDetails = lazy(() => import("@/pages/ChefBookingDetails"));
const ChefsWarehouse = lazy(() => import("@/pages/ChefsWarehouse"));
const StaffPage = lazy(() => import("@/pages/StaffPage"));
const StaffDashboard = lazy(() => import("@/pages/StaffDashboard"));
const StaffSchedule = lazy(() => import("@/components/staff/StaffSchedule"));
const Inventory = lazy(() => import("@/pages/Inventory"));
const Loyalty = lazy(() => import("@/pages/Loyalty"));
const Partnership = lazy(() => import("@/pages/Partnership"));
const MarketingHub = lazy(() => import("@/pages/MarketingHub"));
const PaymentSetup = lazy(() => import("@/pages/PaymentSetup"));
const PaymentSuccess = lazy(() => import("@/pages/PaymentSuccess"));
const ProductionReady = lazy(() => import("@/pages/ProductionReady"));
const Features = lazy(() => import("@/pages/Features"));
const RestaurantRegistration = lazy(() => import("@/pages/RestaurantRegistration"));
const AuthSetup = lazy(() => import("@/pages/AuthSetup"));
const EnhancedDashboard = lazy(() => import("@/pages/EnhancedDashboard"));
const SeedDemoData = lazy(() => import("@/pages/SeedDemoData"));
const Developer = lazy(() => import("@/pages/Developer"));
const ApiDocs = lazy(() => import("@/pages/ApiDocs"));
const OAuthConsent = lazy(() => import("@/pages/OAuthConsent"));
const PostLaunchMonitoring = lazy(() => import("@/pages/PostLaunchMonitoring"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 2,
      retryDelay: 1000,
    },
  },
});

function PageFallback() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <LoadingSpinner />
    </div>
  );
}

const AppContent = forwardRef<HTMLDivElement, object>((_props, ref) => {
  const location = useLocation();

  useEffect(() => {
    initGA();
  }, []);

  useEffect(() => {
    logPageView();
  }, [location]);

  const hideHeader = location.pathname.startsWith('/admin') ||
                    location.pathname.startsWith('/restaurant-owner') ||
                    location.pathname.startsWith('/staff-dashboard');

  return (
    <div ref={ref} className="flex flex-col min-h-screen bg-background">
      {!hideHeader && <Header notificationCenter={<NotificationSystem />} />}
      <main className="flex-grow">
        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Authentication Routes — logged-in users are sent home (log out first) */}
            <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
            <Route path="/signup" element={<PublicOnlyRoute><SignUp /></PublicOnlyRoute>} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />

            {/* Main Routes */}
            <Route path="/" element={<Index />} />
            <Route path="/index" element={<Index />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/loyalty" element={<Loyalty />} />
            <Route path="/profile/loyalty" element={<Loyalty />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/favorites" element={<Favorites />} />

            {/* Restaurant Routes — canonical unified discovery */}
            <Route path="/restaurants" element={<Restaurants />} />
            <Route path="/restaurants/enhanced" element={<Navigate to="/restaurants" replace />} />
            <Route path="/restaurants/featured" element={<Navigate to="/restaurants?sort=rating" replace />} />
            <Route path="/restaurants/nearby" element={<Navigate to="/restaurants?sort=distance" replace />} />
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
            <Route path="/staff/schedule" element={<StaffSchedule />} />
            <Route path="/staff-dashboard" element={<StaffDashboard />} />
            <Route path="/marketing-hub" element={<MarketingHub />} />

            {/* Inventory Management */}
            <Route path="/inventory" element={<Inventory />} />

            {/* Admin Routes — superadmin/system_admin only */}
            <Route path="/admin" element={
              <ProtectedRoute requiredRole="superadmin"><Admin /></ProtectedRoute>
            } />
            <Route path="/database-setup" element={
              <ProtectedRoute requiredRole="superadmin"><DatabaseSetup /></ProtectedRoute>
            } />
            <Route path="/seed-demo-data" element={
              <ProtectedRoute requiredRole="superadmin"><SeedDemoData /></ProtectedRoute>
            } />
            <Route path="/production-ready" element={
              <ProtectedRoute requiredRole="superadmin"><ProductionReady /></ProtectedRoute>
            } />
            <Route path="/post-launch-monitoring" element={
              <ProtectedRoute requiredRole="superadmin"><PostLaunchMonitoring /></ProtectedRoute>
            } />
            <Route path="/developer" element={
              <ProtectedRoute requiredRole="superadmin"><Developer /></ProtectedRoute>
            } />
            <Route path="/api-docs" element={
              <ProtectedRoute requiredRole="superadmin"><ApiDocs /></ProtectedRoute>
            } />

            {/* Restaurant Owner Routes — owner+ */}
            <Route path="/restaurant-owner" element={
              <ProtectedRoute requiredRole="restaurant_owner"><RestaurantOwner /></ProtectedRoute>
            } />
            <Route path="/marketing-hub" element={
              <ProtectedRoute requiredRole="restaurant_owner"><MarketingHub /></ProtectedRoute>
            } />
            <Route path="/payment-setup" element={
              <ProtectedRoute requiredRole="restaurant_owner"><PaymentSetup /></ProtectedRoute>
            } />

            {/* Staff Routes — staff+ */}
            <Route path="/staff" element={
              <ProtectedRoute requiredRole="restaurant_staff"><StaffPage /></ProtectedRoute>
            } />
            <Route path="/staff/schedule" element={
              <ProtectedRoute requiredRole="restaurant_staff"><StaffSchedule /></ProtectedRoute>
            } />
            <Route path="/staff-dashboard" element={
              <ProtectedRoute requiredRole="restaurant_staff"><StaffDashboard /></ProtectedRoute>
            } />
            <Route path="/inventory" element={
              <ProtectedRoute requiredRole="restaurant_staff"><Inventory /></ProtectedRoute>
            } />

            {/* Authenticated User Routes */}
            <Route path="/reservations" element={
              <ProtectedRoute><Reservations /></ProtectedRoute>
            } />
            <Route path="/reservation/:id" element={
              <ProtectedRoute><ReservationDetails /></ProtectedRoute>
            } />
            <Route path="/chef-bookings" element={
              <ProtectedRoute><ChefBookings /></ProtectedRoute>
            } />
            <Route path="/chef-booking/:id" element={
              <ProtectedRoute><ChefBookingDetails /></ProtectedRoute>
            } />
            <Route path="/chefs-warehouse" element={
              <ProtectedRoute><ChefsWarehouse /></ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute><Profile /></ProtectedRoute>
            } />
            <Route path="/profile/loyalty" element={
              <ProtectedRoute><Loyalty /></ProtectedRoute>
            } />
            <Route path="/favorites" element={
              <ProtectedRoute><Favorites /></ProtectedRoute>
            } />
            <Route path="/booking/:restaurantId" element={
              <ProtectedRoute><Booking /></ProtectedRoute>
            } />
            <Route path="/booking-confirmed" element={
              <ProtectedRoute><BookingConfirmed /></ProtectedRoute>
            } />
            <Route path="/loyalty" element={
              <ProtectedRoute><Loyalty /></ProtectedRoute>
            } />
            <Route path="/enhanced-dashboard" element={
              <ProtectedRoute><EnhancedDashboard /></ProtectedRoute>
            } />
            <Route path="/restaurant-registration" element={
              <ProtectedRoute><RestaurantRegistration /></ProtectedRoute>
            } />
            <Route path="/auth-setup" element={
              <ProtectedRoute requiredRole="restaurant_owner"><AuthSetup /></ProtectedRoute>
            } />
            <Route path="/partnership" element={
              <ProtectedRoute><Partnership /></ProtectedRoute>
            } />
            <Route path="/payment-success" element={
              <ProtectedRoute><PaymentSuccess /></ProtectedRoute>
            } />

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
            {/* Legacy / SEO aliases so shared and indexed links never 404 */}
            <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
            <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
            <Route path="/cookie-policy" element={<Navigate to="/cookies" replace />} />
            <Route path="/cookies-policy" element={<Navigate to="/cookies" replace />} />
            <Route path="/accessibility" element={<Accessibility />} />

            {/* 404 Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!hideHeader && <Footer />}
      <PWAInstallPrompt />
      <OfflineIndicator />
    </div>
  );
});
AppContent.displayName = "AppContent";

const App = forwardRef<HTMLDivElement, object>((_props, ref) => {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        <GlobalErrorBoundary level="global">
          <AuthProvider>
            <NotificationProvider>
              <PaymentProvider>
                <Router>
                  <AppContent ref={ref} />
                  <Toaster />
                  <SonnerToaster />
                </Router>
              </PaymentProvider>
            </NotificationProvider>
          </AuthProvider>
        </GlobalErrorBoundary>
      </QueryClientProvider>
    </ThemeProvider>
  );
});
App.displayName = "App";

export default App;
