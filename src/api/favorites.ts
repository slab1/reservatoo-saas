
import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';
import { Restaurant } from '@/api/types';
import { optimizedRestaurantApi } from './restaurant/optimized';

export const favoritesApi = {
  async getFavoritesByUserId(userId: string): Promise<string[]> {
    try {
      // user_favorites table uses user_id column
      const { data, error } = await (supabase as any)
        .from('user_favorites')
        .select('restaurant_id')
        .eq('customer_id', userId);

      if (error) throw error;
      return (data || []).map((fav: any) => fav.restaurant_id);
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  async getFavoriteRestaurants(userId: string): Promise<Restaurant[]> {
    try {
      const favoriteIds = await this.getFavoritesByUserId(userId);
      if (favoriteIds.length === 0) return [];
      
      const restaurants = await optimizedRestaurantApi.getByIds(favoriteIds);
      return restaurants;
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  async isFavorite(userId: string, restaurantId: string): Promise<boolean> {
    try {
      const { data, error } = await (supabase as any)
        .from('user_favorites')
        .select('id')
        .eq('customer_id', userId)
        .eq('restaurant_id', restaurantId)
        .maybeSingle();

      if (error) throw error;
      return !!data;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  async addFavorite(userId: string, restaurantId: string) {
    try {
      const { data, error } = await (supabase as any)
        .from('user_favorites')
        .insert({ customer_id: userId, restaurant_id: restaurantId })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  async removeFavorite(userId: string, restaurantId: string) {
    try {
      const { error } = await (supabase as any)
        .from('user_favorites')
        .delete()
        .eq('customer_id', userId)
        .eq('restaurant_id', restaurantId);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },
};
