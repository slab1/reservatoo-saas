
import { useState, useCallback } from 'react';
import { profileApi } from '@/api/profile';
import { userRoleApi } from '@/api/userRole';
import { UserType } from '@/hooks/use-auth';

export const useUserData = () => {
  const [user, setUser] = useState<UserType>(null);
  const [isUserDataLoading, setIsUserDataLoading] = useState(false);

  const setupUserData = useCallback(async (authUser: any) => {
    if (!authUser) {
      console.log('No auth user, setting user to null');
      setUser(null);
      setIsUserDataLoading(false);
      return;
    }

    try {
      console.log('Starting user data setup for:', authUser.id);
      setIsUserDataLoading(true);
      
      // Fetch user profile and role in parallel with better error handling
      const [profileData, roleData] = await Promise.allSettled([
        profileApi.getById(authUser.id),
        userRoleApi.getByUserId(authUser.id)
      ]);

      console.log('Profile result:', profileData);
      console.log('Role result:', roleData);

      // Extract profile data
      const profile = profileData.status === 'fulfilled' ? profileData.value : null;
      
      // Extract role data with fallback to customer
      let userRole: any = 'customer'; // Default role for restaurant booking system
      if (roleData.status === 'fulfilled' && roleData.value) {
        if (typeof roleData.value === 'string') {
          userRole = roleData.value;
        } else if (typeof roleData.value === 'object' && 'role' in roleData.value) {
          userRole = (roleData.value as any).role;
        }
      } else if (roleData.status === 'rejected') {
        console.warn('Role lookup failed, using default customer role:', roleData.reason);
      }

      // Build user object with safe fallbacks
      const userData: UserType = {
        id: authUser.id,
        email: authUser.email || '',
        name: profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : 
              authUser.user_metadata?.full_name || 
              authUser.email || '',
        role: userRole,
        phone: profile?.phone || authUser.user_metadata?.phone || '',
        address: profile?.address || authUser.user_metadata?.address || '',
        createdAt: authUser.created_at
      };

      console.log('Setting user data:', userData);
      setUser(userData);
    } catch (error) {
      console.error('Error fetching user data:', error);
      // Fallback to basic user data to prevent auth failure
      const basicUser: UserType = {
        id: authUser.id,
        email: authUser.email || '',
        name: authUser.user_metadata?.full_name || authUser.email || '',
        role: 'customer' as any,
        phone: authUser.user_metadata?.phone || '',
        address: authUser.user_metadata?.address || '',
      };
      setUser(basicUser);
    } finally {
      setIsUserDataLoading(false);
    }
  }, []);

  return { user, setUser, setupUserData, isUserDataLoading };
};
