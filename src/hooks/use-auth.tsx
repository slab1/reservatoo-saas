
import { createContext, useContext, ReactNode, useEffect } from 'react';
import { useAuthSession } from './auth/useAuthSession';
import { useUserData } from './auth/useUserData';
import { useAuthActions } from './auth/useAuthActions';
import { AuthLoadingSpinner } from '@/components/auth/AuthLoadingSpinner';
import { UserRole } from '@/api/types';

// Define user type
export type UserType = {
  id: string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  avatar_url?: string;
  role: UserRole;
  phone?: string;
  address?: string;
  reservations?: any[];
  createdAt?: string;
  is_admin?: boolean;
} | null;

// Export UserType as UserDetailsType for backward compatibility
export type UserDetailsType = UserType;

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
  const { session, setSession, loading: sessionLoading } = useAuthSession();
  const { user, setUser, setupUserData, isUserDataLoading } = useUserData();
  const authActions = useAuthActions(user, setUser);

  console.log('AuthProvider state:', { 
    user: !!user, 
    session: !!session, 
    sessionLoading,
    isUserDataLoading
  });

  // Set up user data when session changes
  useEffect(() => {
    if (session?.user) {
      console.log('Session user available, setting up user data');
      setupUserData(session.user);
    } else if (!session) {
      console.log('No session, clearing user data');
      setUser(null);
    }
  }, [session, setupUserData, setUser]);

  // Only consider session loading for main app loading state
  // User data loading is handled separately and doesn't block navigation
  const isLoading = sessionLoading;

  console.log('AuthProvider loading state:', { 
    sessionLoading, 
    isUserDataLoading,
    hasSession: !!session, 
    hasUser: !!user, 
    isLoading 
  });

  // Show loading state only during initial session check
  if (sessionLoading) {
    return <AuthLoadingSpinner />;
  }

  console.log('AuthProvider: Rendering children');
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
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
