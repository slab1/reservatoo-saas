import { useState, useCallback, useRef, useEffect } from 'react';
import { profileApi } from '@/api/profile';
import { userRoleApi } from '@/api/userRole';
import { UserType } from './types';
import { UserRole } from '@/api/types';

// Map database role values to standardized UserRole types
const mapRoleToUserRole = (dbRole: string | null | undefined): UserRole => {
  if (!dbRole) return 'customer';
  
  const roleMap: Record<string, UserRole> = {
    // Map display names
    'Administrator': 'superadmin',
    'System Admin': 'system_admin',
    'Restaurant Owner': 'restaurant_owner',
    'Restaurant Manager': 'restaurant_manager',
    'Inventory Manager': 'inventory_manager',
    'Restaurant Staff': 'restaurant_staff',
    'Customer': 'customer',
    // Map role_id values
    'admin': 'superadmin',
    'superadmin': 'superadmin',
    'system_admin': 'system_admin',
    'restaurant_owner': 'restaurant_owner',
    'restaurant_manager': 'restaurant_manager',
    'inventory_manager': 'inventory_manager',
    'restaurant_staff': 'restaurant_staff',
    'customer': 'customer',
  };
  
  return roleMap[dbRole] || 'customer';
};

export const useUserData = () => {
  const [user, setUser] = useState<UserType>(null);
  const [isUserDataLoading, setIsUserDataLoading] = useState(false);
  const isMounted = useRef(true);

  // Helper to determine if we should be loading user data based on session
  const shouldLoadData = (authUser: any) => {
    return !!authUser && !user;
  };

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, [isUserDataLoading, user]);

  const setupUserData = useCallback(async (authUser: any) => {
    if (!authUser) {
      console.log('useUserData: No auth user, clearing data');
      if (isMounted.current) {
        setUser(null);
        setIsUserDataLoading(false);
      }
      return;
    }

    // Prevent redundant loading if we already have the correct user
    if (user && user.id === authUser.id && !isUserDataLoading) {
      console.log('useUserData: User data already loaded for', authUser.id);
      return;
    }

    try {
      console.log('useUserData: Starting data setup for:', authUser.id);
      if (isMounted.current) {
        setIsUserDataLoading(true);
      }
      
      // Fetch user profile and role in parallel with better error handling
      const [profileData, roleData] = await Promise.allSettled([
        profileApi.getById(authUser.id),
        userRoleApi.getByUserId(authUser.id)
      ]);

      if (!isMounted.current) return;

      console.log('Profile result:', profileData);
      console.log('Role result:', roleData);

      // Extract profile data
      const profile = profileData.status === 'fulfilled' ? profileData.value : null;
      
      // Extract role data with fallback to customer
      let rawRole: string = 'customer';
      if (roleData.status === 'fulfilled' && roleData.value) {
        if (typeof roleData.value === 'string') {
          rawRole = roleData.value;
        } else if (typeof roleData.value === 'object' && 'role' in roleData.value) {
          rawRole = (roleData.value as any).role;
        }
      } else if (roleData.status === 'rejected') {
        console.warn('Role lookup failed, using default customer role:', roleData.reason);
      }

      // Map to standardized role
      const userRole = mapRoleToUserRole(rawRole);
      console.log('Mapped role:', rawRole, '->', userRole);

      // Build user object with safe fallbacks
      const userData: UserType = {
        id: authUser.id,
        email: authUser.email || '',
        name: profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : 
              authUser.user_metadata?.full_name || 
              authUser.email || '',
        firstName: profile?.first_name || authUser.user_metadata?.first_name || authUser.user_metadata?.full_name?.split(' ')[0] || '',
        lastName: profile?.last_name || authUser.user_metadata?.last_name || authUser.user_metadata?.full_name?.split(' ').slice(1).join(' ') || '',
        avatar_url: profile?.avatar_url || authUser.user_metadata?.avatar_url || '',
        role: userRole,
        phone: profile?.phone || authUser.user_metadata?.phone || '',
        address: profile?.address || authUser.user_metadata?.address || '',
        createdAt: authUser.created_at,
        is_admin: userRole === 'superadmin' || userRole === 'system_admin'
      };

      console.log('Setting user data:', userData);
      setUser(userData);
    } catch (error) {
      console.error('Error fetching user data:', error);
      if (!isMounted.current) return;

      // Fallback to basic user data to prevent auth failure
      const basicUser: UserType = {
        id: authUser.id,
        email: authUser.email || '',
        name: authUser.user_metadata?.full_name || authUser.email || '',
        firstName: authUser.user_metadata?.first_name || authUser.user_metadata?.full_name?.split(' ')[0] || '',
        lastName: authUser.user_metadata?.last_name || authUser.user_metadata?.full_name?.split(' ').slice(1).join(' ') || '',
        avatar_url: authUser.user_metadata?.avatar_url || '',
        role: 'customer',
        phone: authUser.user_metadata?.phone || '',
        address: authUser.user_metadata?.address || '',
        is_admin: false
      };
      setUser(basicUser);
    } finally {
      if (isMounted.current) {
        setIsUserDataLoading(false);
      }
    }
  }, [isUserDataLoading, user]);

  return { user, setUser, setupUserData, isUserDataLoading };
};
