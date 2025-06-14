
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { GlobalErrorBoundary } from '@/components/ErrorBoundary/GlobalErrorBoundary';
import { UserNav } from '@/components/UserNav';
import Index from '@/pages/Index';
import Restaurants from '@/pages/Restaurants';
import RestaurantDetails from '@/pages/RestaurantDetails';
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

function App() {
  console.log('App component rendering...');
  
  return (
    <GlobalErrorBoundary level="global">
      <Router>
        <div className="min-h-screen bg-background">
          <UserNav />
          <main>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/restaurants" element={<Restaurants />} />
              <Route path="/restaurant/:id" element={<RestaurantDetails />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/reservations" element={<Reservations />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/restaurant-owner" element={<RestaurantOwner />} />
              <Route path="/chef-bookings" element={<ChefBookings />} />
              <Route path="/chefs-warehouse" element={<ChefsWarehouse />} />
              <Route path="/database-setup" element={<DatabaseSetup />} />
              <Route path="/auth-setup" element={<AuthSetup />} />
              <Route path="/payment-setup" element={<PaymentSetup />} />
              <Route path="/production-ready" element={<ProductionReady />} />
            </Routes>
          </main>
          <Toaster position="bottom-right" />
        </div>
      </Router>
    </GlobalErrorBoundary>
  );
}

export default App;
