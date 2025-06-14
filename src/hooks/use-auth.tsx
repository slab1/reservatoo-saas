
import { createContext, useContext, ReactNode, useEffect } from 'react';
import { useAuthSession } from './auth/useAuthSession';
import { useUserData } from './auth/useUserData';
import { useAuthActions } from './auth/useAuthActions';
import { AuthLoadingSpinner } from '@/components/auth/AuthLoadingSpinner';

// Define user type
export type UserType = {
  id: string;
  email: string;
  name: string;
  role: string;
  phone?: string;
  address?: string;
  reservations?: any[];
  createdAt?: string;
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
  updateUserProfile: (profile: Partial<UserType>) => Promise<void>;
  isLoading: boolean;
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
  isLoading: true
});

// Auth provider component
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { session, setSession, loading } = useAuthSession();
  const { user, setUser, setupUserData } = useUserData();
  const authActions = useAuthActions(user, setUser);

  console.log('AuthProvider state:', { user: !!user, session: !!session, loading });

  // Set up user data when session changes
  useEffect(() => {
    if (session?.user) {
      setupUserData(session.user);
    } else {
      setUser(null);
    }
  }, [session, setupUserData, setUser]);

  // Show loading state
  if (loading) {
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
        isLoading: loading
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
