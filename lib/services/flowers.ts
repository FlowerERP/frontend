import { Flower } from '../types';
import { buildStoreStorageKey, getActiveStoreIdForCurrentUser, subscribeToStoreChange } from './store-scope';
import { canUseStorage, readJson, writeJson } from './storage';

const STORAGE_NAME = 'assortment';
const SEED_MARKER_NAME = 'assortment-seeded';
const DEFAULT_FLOWER_PREFIX = 'default-';
const EMPTY_FLOWERS: Flower[] = [];

let cachedStoreId: string | null = null;
let cachedFlowers: Flower[] | null = null;

const persistFlowers = (storeId: string, flowers: Flower[]): void => {
  writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), flowers);
  cachedStoreId = storeId;
  cachedFlowers = flowers;
};

const loadFlowers = (storeId: string): Flower[] => {
  const key = buildStoreStorageKey(STORAGE_NAME, storeId);
  const markerKey = buildStoreStorageKey(SEED_MARKER_NAME, storeId);
  const stored = window.localStorage.getItem(key);

  if (!stored) {
    cachedStoreId = storeId;
    cachedFlowers = EMPTY_FLOWERS;
    return EMPTY_FLOWERS;
  }

  const parsed = readJson<Flower[]>(key, []);
  const flowers = Array.isArray(parsed) ? parsed : [];
  // Убираем автоматически добавленные стартовые товары прежних версий приложения.
  const cleaned = flowers.filter((flower) => !flower.id.startsWith(DEFAULT_FLOWER_PREFIX));

  if (cleaned.length !== flowers.length) {
    persistFlowers(storeId, cleaned);
  } else {
    cachedStoreId = storeId;
    cachedFlowers = cleaned;
  }

  if (window.localStorage.getItem(markerKey) !== null) {
    window.localStorage.removeItem(markerKey);
  }

  return cleaned;
};

export const flowerService = {
  getFlowers: (): Flower[] => {
    if (!canUseStorage()) return EMPTY_FLOWERS;

    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return EMPTY_FLOWERS;
    if (cachedFlowers && cachedStoreId === storeId) return cachedFlowers;

    return loadFlowers(storeId);
  },

  addFlower: (
    flower: Omit<Flower, 'id' | 'createdAt' | 'popularity'> & { popularity?: number },
  ): Flower => {
    const storeId = getActiveStoreIdForCurrentUser();
    const flowers = flowerService.getFlowers();
    const newFlower: Flower = {
      ...flower,
      id: crypto.randomUUID(),
      popularity: flower.popularity ?? 0,
      createdAt: new Date().toISOString(),
    };

    if (storeId) {
      persistFlowers(storeId, [...flowers, newFlower]);
    }

    return newFlower;
  },

  updateFlower: (id: string, updates: Partial<Flower>): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    const flowers = flowerService.getFlowers();
    const updated = flowers.map((f) => (f.id === id ? { ...f, ...updates } : f));

    if (storeId) {
      persistFlowers(storeId, updated);
    }
  },

  deleteFlower: (id: string): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    const flowers = flowerService.getFlowers();
    const updated = flowers.filter((f) => f.id !== id);

    if (storeId) {
      persistFlowers(storeId, updated);
    }
  },

  // Увеличиваем популярность при продаже/закупке
  incrementPopularity: (ids: string[]): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    const flowers = flowerService.getFlowers();
    const updated = flowers.map((flower) => {
      if (ids.includes(flower.id)) {
        return {
          ...flower,
          popularity: (flower.popularity || 0) + 1,
        };
      }

      return flower;
    });

    if (storeId) {
      persistFlowers(storeId, updated);
    }
  },

  clearTypeFromFlowers: (typeId: string): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    const flowers = flowerService.getFlowers();
    const updated = flowers.map((f) => {
      if (f.typeId === typeId) {
        return { ...f, typeId: '' };
      }

      return f;
    });

    if (storeId) {
      persistFlowers(storeId, updated);
    }
  },
};

export const subscribeToFlowers = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('flowers-updated', callback);
  const unsubscribeStore = subscribeToStoreChange(callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('flowers-updated', callback);
    unsubscribeStore();
  };
};
