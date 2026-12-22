'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { favoritesService, subscribeToFavorites } from '../services/favorites';

const EMPTY_FAVORITES: string[] = [];

export const useFavorites = () => {
  const favorites = useSyncExternalStore(
    subscribeToFavorites,
    () => favoritesService.getFavorites(),
    () => EMPTY_FAVORITES,
  );

  const toggleFavorite = useCallback((productId: string) => {
    favoritesService.toggleFavorite(productId);
    window.dispatchEvent(new Event('favorites-updated'));
  }, []);

  return { favorites, toggleFavorite };
};
