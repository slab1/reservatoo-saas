
import { createContext, useContext, ReactNode, useEffect } from 'react';
import { useAuthSession } from './auth/useAuthSession';
import { useUserData } from './auth/useUserData';
import { useAuthActions } from './auth/useAuthActions';
import { AuthLoadingSpinner } from '@/components/auth/AuthLoadingSpinner';
import { UserType, UserDetailsType } from './auth/types';

export type { UserType, UserDetailsType };

// Define auth context type
interface AuthContextType {
  user: UserType;
  setUser: (user: UserType) => void;
  session: any;
  setSession: (session: any) => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateUserProfile: (profile: Partial<UserType> & { firstName?: string; lastName?: string }) => Promise<void>;
  isLoading: boolean;
  isUserDataLoading: boolean;
}

// Create auth context
const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  session: null,
  setSession: () => {},
  login: async () => {},
  signup: async () => {},
  logout: async () => {},
  resetPassword: async () => {},
  updatePassword: async () => {},
  updateUserProfile: async () => {},
  isLoading: true,
  isUserDataLoading: false
});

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

  // Combine loading states for a comprehensive loading indicator
  // isUserDataLoading is important when we have a session but haven't finished fetching profile/role
  const isLoading = sessionLoading || (!!session && !user && isUserDataLoading);

  // Show loading state only during initial session check
  if (sessionLoading) {
    return <AuthLoadingSpinner />;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        session,
        setSession,
        ...authActions,
        isLoading,
        isUserDataLoading
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
