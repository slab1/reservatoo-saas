
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "@/components/ui/toaster"
import { AuthProvider } from './hooks/use-auth';
import Partnership from "@/pages/Partnership";
import Index from './pages/Index';

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Toaster />
        <BrowserRouter>
          <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/partnership" element={<Partnership />} />
                <Route path="/restaurants" element={<div className="p-8 text-center">Restaurants page coming soon</div>} />
                <Route path="/restaurants/enhanced" element={<div className="p-8 text-center">Enhanced Search coming soon</div>} />
                <Route path="/about" element={<div className="p-8 text-center">About page coming soon</div>} />
                <Route path="/contact" element={<div className="p-8 text-center">Contact page coming soon</div>} />
                <Route path="/login" element={<div className="p-8 text-center">Login page coming soon</div>} />
                <Route path="/signup" element={<div className="p-8 text-center">Sign Up page coming soon</div>} />
                <Route path="/admin" element={<div className="p-8 text-center">Admin page coming soon</div>} />
                <Route path="/partner" element={<Partnership />} />
                <Route path="/pricing" element={<div className="p-8 text-center">Pricing page coming soon</div>} />
                <Route path="/case-studies" element={<div className="p-8 text-center">Case Studies coming soon</div>} />
                <Route path="/help" element={<div className="p-8 text-center">Help Center coming soon</div>} />
                <Route path="/terms" element={<div className="p-8 text-center">Terms of Service coming soon</div>} />
                <Route path="/privacy" element={<div className="p-8 text-center">Privacy Policy coming soon</div>} />
                <Route path="/cookies" element={<div className="p-8 text-center">Cookie Policy coming soon</div>} />
                <Route path="/accessibility" element={<div className="p-8 text-center">Accessibility coming soon</div>} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
