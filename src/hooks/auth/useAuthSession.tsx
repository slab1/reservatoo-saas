
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useAuthSession = () => {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Don't block UI - set loading to false quickly
    const quickLoadTimeout = setTimeout(() => {
      setLoading(false);
    }, 500);

    const initializeAuth = async () => {
      if (initialized) return;
      
      try {
        // Get initial session
        const { data: sessionData, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error("Error getting session:", error);
        }
        
        setSession(sessionData.session);
        setLoading(false);
        setInitialized(true);
        clearTimeout(quickLoadTimeout);

        // Set up auth state listener for future changes
        supabase.auth.onAuthStateChange((event, newSession) => {
          setSession(newSession);
        });
      } catch (error) {
        console.error("Error during initial auth check:", error);
        setSession(null);
        setLoading(false);
        setInitialized(true);
      }
    };

    initializeAuth();

    return () => {
      clearTimeout(quickLoadTimeout);
    };
  }, [initialized]);

  return { session, setSession, loading };
};
