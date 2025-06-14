import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { userRoleApi } from '@/api/userRole';
import { reservationApi } from '@/api/reservation';
import { profileApi } from '@/api/profile';
import { isApiError } from '@/api/utils';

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

  // Helper function to get user role
  const getUserRole = async (userId: string) => {
    try {
      console.log('Fetching user role for:', userId);
      const profileData = await profileApi.getById(userId);
      const reservations = await reservationApi.getByUserId(userId);

      if (isApiError(profileData)) {
        console.error('Error fetching profile data:', profileData.error);
        return; // Stop execution if profile data fetching failed
      }

      // Since profileData is not an API error, it's of type Profile
      const userRoleData = await userRoleApi.getByUserId(userId); // Assuming this also returns a specific type or HandleApiErrorReturnType
      const role = userRoleData && !isApiError(userRoleData) ? userRoleData.role : 'user'; // Check if userRoleData is not an error

      // Construct userData based on UserType, handling potential nulls
      const userData: UserType = {
        id: userId,
        email: profileData.email || '', // Access properties directly now that type is narrowed
        // Combine first_name and last_name to create the name property
        name: profileData.first_name || profileData.last_name
          ? `${profileData.first_name || ''} ${profileData.last_name || ''}`.trim()
          : '',
        role: role, // Add the role property
        // Include optional fields if they exist in profileData
        phone: profileData.phone || undefined, // Access and handle potential null/undefined
        address: profileData.address || undefined, // Access and handle potential null/undefined
        // Ensure reservations is an array, defaulting to empty if not found
        reservations: Array.isArray(reservations) ? reservations : [], // Ensure reservations is an array
      };

      console.log('User data constructed:', userData);
      setUser(userData);
    } catch (error) {
      console.error('Error fetching user data:', error); // Log the error object directly
    }
  };

  // Helper function to set up user data
  const setupUserData = async (authUser: any) => {
    if (authUser) {
      try {
        console.log('Setting up user data for:', authUser.id);
        // Fetch and set the complete user details including role and profile data
        await getUserRole(authUser.id);
        // Also update the user state with basic auth details from Supabase
        setUser(prevUser => ({
          ...(prevUser || {}), // Preserve existing user data if any
          id: authUser.id,
          email: authUser.email || '',
          name: authUser.user_metadata?.full_name || authUser.email || '',
          phone: authUser.user_metadata?.phone || '',
          address: authUser.user_metadata?.address || '',
        }) as UserType); // Cast to UserType
      } catch (error) {
        console.error("Error setting up user data:", error);
      }
    } else {
      console.log('No auth user, setting user to null');
      setUser(null);
    }
  };

  useEffect(() => {
    const getUser = async () => {
      try {
        console.log('AuthProvider: Getting initial session...');
        const { data: sessionData } = await supabase.auth.getSession();
        console.log('Initial session data:', !!sessionData.session);
        
        if (sessionData.session?.user) {
          await setupUserData(sessionData.session.user);
          setSession(sessionData.session);
        } else {
          setUser(null);
          setSession(null);
        }
      } catch (error) {
        console.error("Error during initial auth check:", error);
        setUser(null);
        setSession(null);
      } finally {
        console.log('AuthProvider: Initial loading complete');
        setLoading(false);
      }
    };

    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, !!session);
        if (session?.user) {
          await setupUserData(session.user);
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
      const { error, data } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Update user with role after login
      if (data.user) {
        await setupUserData(data.user);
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

      // If signup was successful, create a user role
      if (data.user) {
        try {
          await userRoleApi.createRole(data.user.id, 'user');
        } catch (roleError) {
          console.error("Error creating user role:", roleError);
        }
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
          phone: profile.phone || null, // Allow null for phone if not provided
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

  // If still loading, show a loading state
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
