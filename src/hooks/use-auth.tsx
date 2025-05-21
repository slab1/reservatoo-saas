import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { userRoleApi } from '@/api/userRole';
import { reservationApi } from '@/api/reservation';
import { profileApi } from '@/api/profile'; // Import profileApi
import { isApiError } from '@/api/utils'; // Import isApiError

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
  console.log("Rendering AuthProvider");

  const [user, setUser] = useState<UserType>(null);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Helper function to get user role
  const getUserRole = async (userId: string) => {
    console.log("Entering getUserRole for userId:", userId);

    try {
      console.log("getUserRole - Fetching profile data.");
      const profileData = await profileApi.getById(userId);
      console.log("getUserRole - Profile data received:", profileData);

      const reservations = await reservationApi.getByUserId(userId);

      if (isApiError(profileData)) {
        console.error('Error fetching profile data:', profileData.error);
        // Optionally, set user to null or a partial user if profile data fetching fails
        setUser(prevUser => prevUser ? { ...prevUser, role: 'user' } : null); // Example: set default role if profile fails
        return;
      }

      // Since profileData is not an API error, it's of type Profile
      const userRoleData = await userRoleApi.getByUserId(userId); // Assuming this also returns a specific type or HandleApiErrorReturnType
      console.log("getUserRole - User role data received:", userRoleData);

      const role = userRoleData && !isApiError(userRoleData) ? userRoleData.role : 'user'; // Check if userRoleData is not an error

      // Construct userData based on UserType, handling potential nulls
      const userData: UserType = {
        id: userId,
        email: profileData?.email || '', // Use optional chaining just in case, although type is narrowed
        // Combine first_name and last_name to create the name property
        name: profileData?.first_name || profileData?.last_name
          ? `${profileData?.first_name || ''} ${profileData?.last_name || ''}`.trim()
          : '',
        role: role, // Add the role property
        // Include optional fields if they exist in profileData
        phone: profileData?.phone || undefined, // Use optional chaining
        address: profileData?.address || undefined, // Use optional chaining
        // Ensure reservations is an array, defaulting to empty if not found
        reservations: Array.isArray(reservations) ? reservations : [], // Ensure reservations is an array
      };
      console.log("getUserRole - Constructing userData.");
      setUser(userData);

    } catch (error) {
      console.error('Error fetching user data:', error); // Log the error object directly
      // Consider setting the user state to null or a partial user here as well
      setUser(null);
    }
  };

  // Helper function to set up user data
  const setupUserData = async (authUser: any) => {
    console.log("Entering setupUserData for user:", authUser.id);
    if (authUser) {
      try {
        // Fetch and set the complete user details including role and profile data
        await getUserRole(authUser.id);
        // Also update the user state with basic auth details from Supabase
        setUser(prevUser => ({
          // Merge previous user data (from getUserRole) with basic auth details
          ...(prevUser || {}), // Preserve existing user data if any
          // Overwrite with more current auth details if available
          // Ensure these fields are consistent with the UserType definition
          id: authUser.id,
          email: authUser.email || '',
          name: authUser.user_metadata?.full_name || authUser.email || '',
          phone: authUser.user_metadata?.phone || '',
          address: authUser.user_metadata?.address || '',
        }) as UserType); // Cast to UserType
        console.log("setupUserData - User state updated.");
      } catch (error) {
        console.error("Error setting up user data:", error);
      }
    } else {
      setUser(null);
    }
  };

  useEffect(() => {
    console.log("AuthProvider useEffect running");
    const getUser = async () => {
      try {
        console.log("useEffect - Calling supabase.auth.getSession()");
        const { data: sessionData } = await supabase.auth.getSession();
        console.log("useEffect - Received session data:", sessionData);
        if (sessionData.session?.user) {
          setSession(sessionData.session);
        } else {
          setUser(null);
          setSession(null);
        }
      } catch (error) {
        console.error("Error during initial auth check:", error);
        setUser(null);
        setSession(null);
      }
    };

    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          console.log("onAuthStateChange - User found, setting up user data:", session.user);
          // Use a small timeout to allow other potential updates to settle
          setTimeout(async () => {
            await setupUserData(session.user);
            setSession(session);
            setLoading(false); // Ensure loading is set to false
          }, 10); // Small delay
        } else {
          setUser(null);
          setSession(null);
          setLoading(false); // Ensure loading is set to false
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

  console.log("AuthProvider rendering children?", !loading && children);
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