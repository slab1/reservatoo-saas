
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useAuthSession = () => {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let subscription: any = null;
    
    const initializeAuth = async () => {
      try {
        console.log('AuthSession: Getting initial session...');
        
        // Get initial session first to avoid race conditions with listener
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error("Error getting session:", error);
        }
        
        if (mounted) {
          console.log('Initial session data:', !!initialSession);
          setSession(initialSession);
          // Don't set loading to false yet, let the listener handle it or do it after listener is set up
        }

        // Set up auth state listener
        const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(
          async (event, currentSession) => {
            console.log('Auth state change:', event, !!currentSession);
            if (mounted) {
              setSession(currentSession);
              setLoading(false); // Once listener is active, we're definitely not loading
            }
          }
        );

        subscription = authSubscription;

        // If we've reached here, we're done initializing even if listener hasn't fired yet
        if (mounted) {
          setLoading(false);
        }
      } catch (error) {
        console.error("Error during initial auth check:", error);
        if (mounted) {
          setSession(null);
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, []);

  return { session, setSession, loading };
};
