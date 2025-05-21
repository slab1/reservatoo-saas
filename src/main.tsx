
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App.tsx'
import './index.css'
import { AuthProvider } from '@/hooks/use-auth'

// Create a client
const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <BrowserRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
    <QueryClientProvider client={queryClient}>
      <AuthProvider> 
        <App />
      </AuthProvider> 
    </QueryClientProvider>
  </BrowserRouter>
);
