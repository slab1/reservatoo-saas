
import { Routes, Route } from 'react-router-dom'
import Index from './pages/Index'
import Profile from './pages/Profile'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import Admin from './pages/Admin'
import RestaurantOwner from './pages/RestaurantOwner'
import Reservations from './pages/Reservations'
import BookingConfirmed from './pages/BookingConfirmed'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Toaster } from './components/ui/toaster'
import ChefsWarehouse from './pages/ChefsWarehouse'
import ChefBookings from './pages/ChefBookings'
import ChefBookingDetails from './pages/ChefBookingDetails'
import VerifyEmail from './pages/VerifyEmail'
import { GlobalErrorBoundary } from './components/ErrorBoundary/GlobalErrorBoundary'
import { Suspense } from 'react'
import { EnhancedLoadingSpinner } from './components/ui/enhanced-loading-spinner'
import Restaurants from './pages/Restaurants'
import RestaurantDetails from './pages/RestaurantDetails'
import About from './pages/About'
import Contact from './pages/Contact'
import Help from './pages/Help'
import NotFound from './pages/NotFound'
import { Toaster as SonnerToaster } from 'sonner'

function App() {
  return (
    <GlobalErrorBoundary level="global">
      <div className="flex flex-col min-h-screen bg-background">
        <GlobalErrorBoundary level="component">
          <Header />
        </GlobalErrorBoundary>
        
        <main className="flex-grow pt-20">
          <GlobalErrorBoundary level="page">
            <Suspense fallback={
              <div className="flex justify-center items-center h-64">
                <EnhancedLoadingSpinner 
                  size="lg" 
                  text="Loading content..." 
                  variant="default"
                />
              </div>
            }>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<SignUp />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/restaurant-owner" element={<RestaurantOwner />} />
                <Route path="/reservations" element={<Reservations />} />
                <Route path="/booking-confirmed" element={<BookingConfirmed />} />
                <Route path="/chefs-warehouse" element={<ChefsWarehouse />} />
                <Route path="/chef-bookings" element={<ChefBookings />} />
                <Route path="/chef-booking/:id" element={<ChefBookingDetails />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/restaurants" element={<Restaurants />} />
                <Route path="/restaurants/:id" element={<RestaurantDetails />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/help" element={<Help />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </GlobalErrorBoundary>
        </main>
        
        <GlobalErrorBoundary level="component">
          <Footer />
        </GlobalErrorBoundary>
      </div>
      <Toaster />
      <SonnerToaster position="top-right" richColors closeButton />
    </GlobalErrorBoundary>
  );
}

export default App;
