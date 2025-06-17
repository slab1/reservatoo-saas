
import { useQuery } from '@tanstack/react-query';
import { favoritesApi } from '@/api/favorites';
import { useAuth } from './use-auth';

export const useFavoritesList = () => {
  const { user } = useAuth();

  const queryKey = ['favorites', user?.id];

  const { data: favoriteRestaurants, isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: () => {
      if (!user) return [];
      return favoritesApi.getFavoriteRestaurants(user.id);
    },
    enabled: !!user,
  });

  return {
    favoriteRestaurants: favoriteRestaurants || [],
    isLoading,
    error,
    refetch
  };
};
