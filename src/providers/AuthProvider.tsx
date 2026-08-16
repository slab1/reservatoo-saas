
import { ReactNode, useEffect } from 'react';
import { useAuthSession } from '../hooks/auth/useAuthSession';
import { useUserData } from '../hooks/auth/useUserData';
import { useAuthActions } from '../hooks/auth/useAuthActions';
import { AuthContext } from '../contexts/AuthContext';

// Auth provider component
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { session, setSession, loading: sessionLoading, initialized } = useAuthSession();
  const { user, setUser, setupUserData, isUserDataLoading } = useUserData();
  const authActions = useAuthActions(user, setUser);

  // Set up user data when session changes
  useEffect(() => {
    if (session?.user) {
      console.log('AuthProvider: Session detected, triggering user data setup');
      setupUserData(session.user);
    } else if (initialized && !session) {
      console.log('AuthProvider: No session detected, clearing user data');
      setUser(null);
    }
  }, [session, setupUserData, setUser, initialized]);

  // Combine loading states. Do NOT block the entire tree on the initial session
  // check — public routes should render immediately. Route guards / consumers
  // that actually need auth read `isLoading` from the context.
  const isLoading = sessionLoading || (!!session && !user && isUserDataLoading);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        session,
        setSession,
        login: authActions.login,
        signup: authActions.signup,
        logout: authActions.logout,
        resetPassword: authActions.resetPassword,
        updatePassword: authActions.updatePassword,
        updateUserProfile: authActions.updateUserProfile,
        isLoading,
        isUserDataLoading
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
