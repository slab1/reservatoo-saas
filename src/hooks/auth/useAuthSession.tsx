import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useAuthSession = () => {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let mounted = true;
    let authSubscription: any = null;
    
    // Don't block UI - set loading to false quickly
    const quickLoadTimeout = setTimeout(() => {
      if (mounted) setLoading(false);
    }, 1500);

    const initializeAuth = async () => {
      if (initialized) return;
      
      try {
        console.log('AuthSession: Getting initial session...');
        // Get initial session
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error("Error getting session:", error);
        }
        
        if (mounted) {
          console.log('Initial session data:', !!initialSession);
          setSession(initialSession);
          setInitialized(true);
          clearTimeout(quickLoadTimeout);
          setLoading(false);
        }

        // Set up auth state listener
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, currentSession) => {
            console.log('Auth state change:', event, !!currentSession);
            if (mounted) {
              setSession(currentSession);
              setLoading(false);
            }
          }
        );

        authSubscription = subscription;
      } catch (error) {
        console.error("Error during initial auth check:", error);
        if (mounted) {
          setSession(null);
          setLoading(false);
          setInitialized(true);
          clearTimeout(quickLoadTimeout);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
      clearTimeout(quickLoadTimeout);
      if (authSubscription) {
        authSubscription.unsubscribe();
      }
    };
  }, [initialized]);

  return { session, setSession, loading };
};
