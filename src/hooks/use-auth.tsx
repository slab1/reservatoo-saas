
import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { profileApi } from '@/api/profile';
import { userRoleApi } from '@/api/userRole';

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

  // Enhanced user setup that fetches profile and role from database
  const setupUserData = async (authUser: any) => {
    if (!authUser) {
      console.log('No auth user, setting user to null');
      setUser(null);
      return;
    }

    try {
      console.log('Fetching user data for:', authUser.id);
      
      // Fetch user profile and role in parallel
      const [profileData, roleData] = await Promise.all([
        profileApi.getById(authUser.id),
        userRoleApi.getByUserId(authUser.id)
      ]);

      console.log('Profile data:', profileData);
      console.log('Role data:', roleData);

      // Determine user role
      let userRole = 'user'; // Default role
      if (roleData && !('error' in roleData)) {
        userRole = roleData.role || 'user';
      }

      // Build user object
      const userData: UserType = {
        id: authUser.id,
        email: authUser.email || '',
        name: profileData ? `${profileData.first_name} ${profileData.last_name}`.trim() : 
              authUser.user_metadata?.full_name || 
              authUser.email || '',
        role: userRole,
        phone: profileData?.phone || authUser.user_metadata?.phone || '',
        address: profileData?.address || authUser.user_metadata?.address || '',
        createdAt: authUser.created_at
      };

      console.log('Setting user data:', userData);
      setUser(userData);
    } catch (error) {
      console.error('Error fetching user data:', error);
      // Fallback to basic user data
      const basicUser: UserType = {
        id: authUser.id,
        email: authUser.email || '',
        name: authUser.user_metadata?.full_name || authUser.email || '',
        role: 'user',
        phone: authUser.user_metadata?.phone || '',
        address: authUser.user_metadata?.address || '',
      };
      setUser(basicUser);
    }
  };

  useEffect(() => {
    let mounted = true;
    
    const initializeAuth = async () => {
      try {
        console.log('AuthProvider: Getting initial session...');
        
        // Set up auth state listener first
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            console.log('Auth state change:', event, !!session);
            if (mounted) {
              setSession(session);
              if (session?.user) {
                await setupUserData(session.user);
              } else {
                setUser(null);
              }
            }
          }
        );

        // Get initial session
        const { data: sessionData } = await supabase.auth.getSession();
        
        if (mounted) {
          console.log('Initial session data:', !!sessionData.session);
          setSession(sessionData.session);
          
          if (sessionData.session?.user) {
            await setupUserData(sessionData.session.user);
          } else {
            setUser(null);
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

      // User data will be set via the auth state change listener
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

      // User data will be set via the auth state change listener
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
      setSession(null);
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
      if (!user) throw new Error('No user logged in');

      // Update auth metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          full_name: profile.name,
          phone: profile.phone || null,
          address: profile.address,
        },
      });
      if (authError) throw authError;

      // Update profile in database
      if (profile.name) {
        const nameParts = profile.name.split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';
        
        await profileApi.update(user.id, {
          first_name: firstName,
          last_name: lastName,
          phone: profile.phone || '',
          email: user.email,
          id: user.id,
          address: profile.address || '',
          created_at: '',
          updated_at: ''
        });
      }

      // Update local user state
      setUser({
        ...user,
        ...profile,
      });

      toast.success('Profile updated successfully!');
    } catch (error: any) {
      toast.error('Error updating profile');
      console.error('Update profile error:', error.message);
      throw error;
    }
  };

  // Show loading state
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
