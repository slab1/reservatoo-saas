import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Session } from '@supabase/supabase-js';
import { logger } from '@/utils/logger';

export const useAuthSession = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let mounted = true;
    let authSubscription: { unsubscribe: () => void } | null = null;

    const initializeAuth = async () => {
      try {
        if (!initialized) {
          logger.debug('[auth] Restoring session from storage…');
          // Get initial session
          const { data: { session: initialSession }, error } = await supabase.auth.getSession();

          if (error) {
            logger.error('[auth] Failed to restore session:', error.message);
          }

          if (mounted) {
            logger.debug(
              initialSession
                ? `[auth] Restored session for user ${initialSession.user.id}`
                : '[auth] No stored session — continuing as a signed-out visitor'
            );
            setSession(initialSession);
            setInitialized(true);
            setLoading(false);
          }
        }

        // Set up auth state listener - always do this if not already done
        if (!authSubscription) {
          const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, currentSession) => {
              logger.debug(
                `[auth] ${event} — ${currentSession ? `session active for user ${currentSession.user.id}` : 'no active session'}`
              );
              if (mounted) {
                setSession(currentSession);
                setLoading(false);
              }
            }
          );
          authSubscription = subscription;
        }
      } catch (error) {
        logger.error(
          '[auth] Unexpected error while initialising authentication:',
          error instanceof Error ? error.message : error
        );
        if (mounted) {
          setSession(null);
          setLoading(false);
          setInitialized(true);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
      if (authSubscription) {
        logger.debug('[auth] Removing auth state listener');
        authSubscription.unsubscribe();
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Remove initialized from dependencies to prevent re-running and unsubscribing

  return { session, setSession, loading, initialized };
};
