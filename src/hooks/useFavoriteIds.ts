
import { useQuery } from '@tanstack/react-query';
import { favoritesApi } from '@/api/favorites';

export const useFavoriteIds = (userId?: string) => {
  const { data: favoriteIds, isLoading, error } = useQuery({
    queryKey: ['favoriteIds', userId],
    queryFn: () => {
      if (!userId) return [];
      return favoritesApi.getFavoritesByUserId(userId);
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 mins
  });

  return {
    favoriteIds: favoriteIds || [],
    isLoading,
    error,
  };
};
