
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
  const [user, setUser] = useState<UserType>(null);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  console.log('AuthProvider state:', { user: !!user, session: !!session, loading });

  // Simplified user setup that doesn't block the UI
  const setupBasicUserData = (authUser: any) => {
    if (authUser) {
      const basicUser: UserType = {
        id: authUser.id,
        email: authUser.email || '',
        name: authUser.user_metadata?.full_name || authUser.email || '',
        role: 'user', // Default role
        phone: authUser.user_metadata?.phone || '',
        address: authUser.user_metadata?.address || '',
      };
      console.log('Setting basic user data:', basicUser);
      setUser(basicUser);
    } else {
      console.log('No auth user, setting user to null');
      setUser(null);
    }
  };

  useEffect(() => {
    let mounted = true;
    
    const initializeAuth = async () => {
      try {
        console.log('AuthProvider: Getting initial session...');
        
        // Set up auth state listener first
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          (event, session) => {
            console.log('Auth state change:', event, !!session);
            if (mounted) {
              if (session?.user) {
                setupBasicUserData(session.user);
                setSession(session);
              } else {
                setUser(null);
                setSession(null);
              }
            }
          }
        );

        // Get initial session with timeout
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Session fetch timeout')), 5000)
        );

        const { data: sessionData } = await Promise.race([sessionPromise, timeoutPromise]) as any;
        
        if (mounted) {
          console.log('Initial session data:', !!sessionData.session);
          
          if (sessionData.session?.user) {
            setupBasicUserData(sessionData.session.user);
            setSession(sessionData.session);
          } else {
            setUser(null);
            setSession(null);
          }
        }

        return () => {
          subscription.unsubscribe();
        };
      } catch (error) {
        console.error("Error during initial auth check:", error);
        if (mounted) {
          setUser(null);
          setSession(null);
        }
      } finally {
        if (mounted) {
          console.log('AuthProvider: Initial loading complete');
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, []);

  // Login function
  const login = async (email: string, password: string) => {
    try {
      const { error, data } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Basic user setup after login
      if (data.user) {
        setupBasicUserData(data.user);
      }
    } catch (error: any) {
      throw new Error(error.message || 'Error logging in');
    }
  };

  // Signup function
  const signup = async (name: string, email: string, password: string) => {
    try {
      const { error, data } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
          },
          emailRedirectTo: `${window.location.origin}/verify-email`,
        },
      });

      if (error) throw error;

      // Basic user setup after signup
      if (data.user) {
        setupBasicUserData(data.user);
      }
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
          phone: profile.phone || null,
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

  // Show loading state with timeout protection
  if (loading) {
    console.log('AuthProvider: Still loading, showing loading state');
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  console.log('AuthProvider: Rendering children');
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
