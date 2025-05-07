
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
import { useAuth } from './hooks/use-auth'
import ChefsWarehouse from './pages/ChefsWarehouse'
import ChefBookings from './pages/ChefBookings'
import ChefBookingDetails from './pages/ChefBookingDetails'
import VerifyEmail from './pages/VerifyEmail'

function App() {
  // Auth state is now managed entirely within the AuthProvider
  // No need to duplicate auth logic here as it's handled in useAuth hook

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-grow">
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
        </Routes>
      </main>
      <Footer />
      <Toaster />
    </div>
  );
}

export default App;
