
import { supabase } from '@/integrations/supabase/client';
import { handleApiError } from './utils';

export const favoritesApi = {
  async getFavoritesByUserId(userId: string): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('user_favorites')
        .select('restaurant_id')
        .eq('user_id', userId);

      if (error) throw error;
      return data.map(fav => fav.restaurant_id);
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  async isFavorite(userId: string, restaurantId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_favorites')
        .select('id')
        .eq('user_id', userId)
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
      const { data, error } = await supabase
        .from('user_favorites')
        .insert({ user_id: userId, restaurant_id: restaurantId })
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
      const { error } = await supabase
        .from('user_favorites')
        .delete()
        .eq('user_id', userId)
        .eq('restaurant_id', restaurantId);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },
};
