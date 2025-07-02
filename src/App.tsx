import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { landingConfig } from "@/config/landing"
import { MarketingPage } from "@/pages/marketing"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "@/components/ui/toaster"
import { AuthProvider } from './hooks/use-auth';
import { Dashboard } from './pages/dashboard';
import { RequireAuth } from './components/auth/RequireAuth';
import { Profile } from './pages/profile';
import { RestaurantAdmin } from './pages/restaurant-admin';
import { Restaurant } from './pages/restaurant';
import { Pricing } from './pages/pricing';
import { Reservations } from './pages/reservations';
import { Settings } from './pages/settings';
import Partnership from "@/pages/Partnership";

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MarketingPage config={landingConfig} />} />
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="/restaurant-admin" element={<RequireAuth><RestaurantAdmin /></RequireAuth>} />
          <Route path="/restaurant/:restaurantId" element={<RequireAuth><Restaurant /></RequireAuth>} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/reservations" element={<RequireAuth><Reservations /></RequireAuth>} />
          <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
          <Route path="/partnership" element={<Partnership />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
