import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';

import Index from '@/pages/Index';
import Restaurants from '@/pages/Restaurants';
import RestaurantDetails from '@/pages/RestaurantDetails';
import BookingConfirmed from '@/pages/BookingConfirmed';
import Login from '@/pages/Login';
import SignUp from '@/pages/SignUp';
import VerifyEmail from '@/pages/VerifyEmail';
import Profile from '@/pages/Profile';
import Reservations from '@/pages/Reservations';
import About from '@/pages/About';
import Features from '@/pages/Features';
import CaseStudies from '@/pages/CaseStudies';
import Partner from '@/pages/Partner';
import Help from '@/pages/Help';
import Pricing from '@/pages/Pricing';
import Contact from '@/pages/Contact';
import Accessibility from '@/pages/Accessibility';
import TermsOfService from '@/pages/TermsOfService';
import PrivacyPolicy from '@/pages/PrivacyPolicy';
import CookiePolicy from '@/pages/CookiePolicy';
import ChefsWarehouse from '@/pages/ChefsWarehouse';
import Admin from '@/pages/Admin';
import RestaurantOwner from '@/pages/RestaurantOwner';
import NotFound from '@/pages/NotFound';
import PaymentSuccess from "./pages/PaymentSuccess";

import { ensureStorageBuckets } from "./integrations/supabase/setupStorage";

function App() {
  const location = useLocation();

  useEffect(() => {
    // Initialize storage buckets
    ensureStorageBuckets();

    // Function to handle route changes
    const handleRouteChange = () => {
      // Example: Log the route change to the console
      console.log('Route changed to:', location.pathname);
      
      // You can add more sophisticated analytics or tracking here
      // For example, using Google Analytics, Mixpanel, etc.
    };

    // Call the function on initial render and when the location changes
    handleRouteChange();

    // Return a cleanup function to avoid memory leaks
    return () => {
      // Optional: Clean up any event listeners or subscriptions here
    };
  }, [location]);

  return (
    <>
      <Toaster position="bottom-right" richColors closeButton />

      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/restaurants" element={<Restaurants />} />
        <Route path="/restaurants/:id" element={<RestaurantDetails />} />
        <Route path="/booking-confirmed" element={<BookingConfirmed />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/reservations" element={<Reservations />} />
        <Route path="/about" element={<About />} />
        <Route path="/features" element={<Features />} />
        <Route path="/case-studies" element={<CaseStudies />} />
        <Route path="/partner" element={<Partner />} />
        <Route path="/help" element={<Help />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/accessibility" element={<Accessibility />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/cookie-policy" element={<CookiePolicy />} />
        <Route path="/chefs-warehouse" element={<ChefsWarehouse />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/restaurant-owner" element={<RestaurantOwner />} />
        <Route path="/payment-success" element={<PaymentSuccess />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
