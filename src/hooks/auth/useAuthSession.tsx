
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useAuthSession = () => {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    
    const initializeAuth = async () => {
      try {
        console.log('AuthSession: Getting initial session...');
        
        // Set up auth state listener first
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            console.log('Auth state change:', event, !!session);
            if (mounted) {
              setSession(session);
            }
          }
        );

        // Get initial session
        const { data: sessionData } = await supabase.auth.getSession();
        
        if (mounted) {
          console.log('Initial session data:', !!sessionData.session);
          setSession(sessionData.session);
        }

        return () => {
          subscription.unsubscribe();
        };
      } catch (error) {
        console.error("Error during initial auth check:", error);
        if (mounted) {
          setSession(null);
        }
      } finally {
        if (mounted) {
          console.log('AuthSession: Initial loading complete');
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, []);

  return { session, setSession, loading };
};
