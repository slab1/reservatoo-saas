
import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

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
  const [user, setUser] = useState<UserType>(null);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getUser = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user) {
        const userData = sessionData.session.user;
        setUser({
          id: userData.id,
          email: userData.email || '',
          name: userData.user_metadata?.full_name || userData.email || '',
          role: userData.user_metadata?.role || 'user',
          phone: userData.user_metadata?.phone || '',
          address: userData.user_metadata?.address || '',
        });
        setSession(sessionData.session);
      }
      setLoading(false);
    };

    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            name: session.user.user_metadata?.full_name || session.user.email || '',
            role: session.user.user_metadata?.role || 'user',
            phone: session.user.user_metadata?.phone || '',
            address: session.user.user_metadata?.address || '',
          });
          setSession(session);
        } else {
          setUser(null);
          setSession(null);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Login function
  const login = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
    } catch (error: any) {
      throw new Error(error.message || 'Error logging in');
    }
  };

  // Signup function
  const signup = async (name: string, email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            role: 'user',
          },
          emailRedirectTo: `${window.location.origin}/verify-email`,
        },
      });
      if (error) throw error;
    } catch (error: any) {
      throw new Error(error.message || 'Error signing up');
    }
  };

  // Logout function
  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
    } catch (error: any) {
      toast.error('Error logging out');
      console.error('Logout error:', error.message);
    }
  };

  // Reset password function
  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
    } catch (error: any) {
      throw new Error(error.message || 'Error sending password reset email');
    }
  };

  // Update password function
  const updatePassword = async (password: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password,
      });
      if (error) throw error;
    } catch (error: any) {
      throw new Error(error.message || 'Error updating password');
    }
  };

  // Update user profile function
  const updateUserProfile = async (profile: Partial<UserType>) => {
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: profile.name,
          phone: profile.phone,
          address: profile.address,
        },
      });
      if (error) throw error;
      
      if (user) {
        setUser({
          ...user,
          ...profile,
        });
      }
      
      toast.success('Profile updated successfully!');
    } catch (error: any) {
      toast.error('Error updating profile');
      console.error('Update profile error:', error.message);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        session,
        setSession,
        login,
        signup,
        logout,
        resetPassword,
        updatePassword,
        updateUserProfile,
        isLoading: loading
      }}
    >
      {!loading && children}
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
