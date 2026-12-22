import { Bouquet } from '../types';
import { buildStoreStorageKey, getActiveStoreIdForCurrentUser, subscribeToStoreChange } from './store-scope';
import { canUseStorage, readJson, writeJson } from './storage';

const STORAGE_NAME = 'bouquets';
const EMPTY_BOUQUETS: Bouquet[] = [];

let cachedStoreId: string | null = null;
let cachedBouquets: Bouquet[] | null = null;

const persistBouquets = (storeId: string, bouquets: Bouquet[]): void => {
  writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), bouquets);
  cachedStoreId = storeId;
  cachedBouquets = bouquets;
};

export const bouquetService = {
  getBouquets: (): Bouquet[] => {
    if (!canUseStorage()) return EMPTY_BOUQUETS;

    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return EMPTY_BOUQUETS;
    if (cachedBouquets && cachedStoreId === storeId) return cachedBouquets;

    const key = buildStoreStorageKey(STORAGE_NAME, storeId);
    const stored = window.localStorage.getItem(key);
    if (!stored) {
      cachedStoreId = storeId;
      cachedBouquets = EMPTY_BOUQUETS;
      return cachedBouquets;
    }

    const parsed = readJson<Bouquet[]>(key, []);
    cachedStoreId = storeId;
    cachedBouquets = Array.isArray(parsed) ? parsed : EMPTY_BOUQUETS;

    return cachedBouquets;
  },

  addBouquet: (bouquet: Omit<Bouquet, 'id' | 'createdAt'>): Bouquet => {
    const storeId = getActiveStoreIdForCurrentUser();
    const bouquets = bouquetService.getBouquets();
    const newBouquet: Bouquet = {
      ...bouquet,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    if (storeId) {
      persistBouquets(storeId, [...bouquets, newBouquet]);
    }

    return newBouquet;
  },

  deleteBouquet: (id: string): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    const bouquets = bouquetService.getBouquets();

    if (storeId) {
      persistBouquets(
        storeId,
        bouquets.filter((b) => b.id !== id),
      );
    }
  },
};

export const subscribeToBouquets = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('bouquets-updated', callback);
  const unsubscribeStore = subscribeToStoreChange(callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('bouquets-updated', callback);
    unsubscribeStore();
  };
};
