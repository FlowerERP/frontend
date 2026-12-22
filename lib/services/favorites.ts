import { buildStoreStorageKey, getActiveStoreIdForCurrentUser, subscribeToStoreChange } from './store-scope';
import { canUseStorage, readJson, writeJson } from './storage';

const STORAGE_NAME = 'favorite-products';
const EMPTY_FAVORITES: string[] = [];

let cachedStoreId: string | null = null;
let cachedFavorites: string[] | null = null;

export const favoritesService = {
  getFavorites: (): string[] => {
    if (!canUseStorage()) return EMPTY_FAVORITES;

    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return EMPTY_FAVORITES;
    if (cachedFavorites && cachedStoreId === storeId) return cachedFavorites;

    const key = buildStoreStorageKey(STORAGE_NAME, storeId);
    const stored = window.localStorage.getItem(key);
    if (!stored) {
      cachedStoreId = storeId;
      cachedFavorites = EMPTY_FAVORITES;
      return cachedFavorites;
    }

    const parsed = readJson<string[]>(key, []);
    cachedStoreId = storeId;
    cachedFavorites = Array.isArray(parsed) ? parsed : EMPTY_FAVORITES;

    return cachedFavorites;
  },

  toggleFavorite: (productId: string): string[] => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return favoritesService.getFavorites();

    const favorites = favoritesService.getFavorites();
    const updated = favorites.includes(productId)
      ? favorites.filter((id) => id !== productId)
      : [...favorites, productId];

    writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), updated);
    cachedStoreId = storeId;
    cachedFavorites = updated;

    return updated;
  },
};

export const subscribeToFavorites = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('favorites-updated', callback);
  const unsubscribeStore = subscribeToStoreChange(callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('favorites-updated', callback);
    unsubscribeStore();
  };
};
