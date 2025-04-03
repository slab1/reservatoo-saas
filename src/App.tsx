
import { Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/use-auth";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";

// Pages
import { Index } from "@/pages/Index";
import { NotFound } from "@/pages/NotFound";
import { Restaurants } from "@/pages/Restaurants";
import { RestaurantDetails } from "@/pages/RestaurantDetails";
import { Reservations } from "@/pages/Reservations";
import { Login } from "@/pages/Login";
import { SignUp } from "@/pages/SignUp";
import { About } from "@/pages/About";
import { Help } from "@/pages/Help";
import { ChefsWarehouse } from "@/pages/ChefsWarehouse";
import { Features } from "@/pages/Features";
import { Pricing } from "@/pages/Pricing";
import { Contact } from "@/pages/Contact";
import { Admin } from "@/pages/Admin";
import { RestaurantOwner } from "@/pages/RestaurantOwner";
import { VerifyEmail } from "@/pages/VerifyEmail";
import { Profile } from "@/pages/Profile";
import { Partner } from "@/pages/Partner";
import { CaseStudies } from "@/pages/CaseStudies";
import { Booking } from "@/pages/Booking";
import { TermsOfService } from "@/pages/TermsOfService";
import { PrivacyPolicy } from "@/pages/PrivacyPolicy";
import { CookiePolicy } from "@/pages/CookiePolicy";
import { Accessibility } from "@/pages/Accessibility";

// Components
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

// Create a new QueryClient instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="flex flex-col min-h-screen">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/restaurants" element={<Restaurants />} />
              <Route path="/restaurants/:id" element={<RestaurantDetails />} />
              <Route path="/reservations" element={<Reservations />} />
              <Route path="/booking/:restaurantId" element={<Booking />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/about" element={<About />} />
              <Route path="/chef" element={<ChefsWarehouse />} />
              <Route path="/features" element={<Features />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/help" element={<Help />} />
              <Route path="/admin/*" element={<Admin />} />
              <Route path="/restaurant-owner/*" element={<RestaurantOwner />} />
              <Route path="/partner" element={<Partner />} />
              <Route path="/case-studies" element={<CaseStudies />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/cookies" element={<CookiePolicy />} />
              <Route path="/accessibility" element={<Accessibility />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          {/* Footer is only rendered once here and not in individual pages */}
          <Footer />
        </div>
        <Toaster />
        <SonnerToaster position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
