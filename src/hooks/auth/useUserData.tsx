
import { useState, useCallback } from 'react';
import { profileApi } from '@/api/profile';
import { userRoleApi } from '@/api/userRole';
import { UserType } from '@/hooks/use-auth';

export const useUserData = () => {
  const [user, setUser] = useState<UserType>(null);

  const setupUserData = useCallback(async (authUser: any) => {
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
  }, []);

  return { user, setUser, setupUserData };
};
