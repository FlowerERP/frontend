import { ProductType } from '../types';
import {
  BOUQUET_TYPE_ID,
  DEFAULT_PRODUCT_TYPES,
  FAVORITES_TYPE_ID,
  isFavoritesTypeId,
  isSystemTypeId,
} from '../default-catalog';
import { buildStoreStorageKey, getActiveStoreIdForCurrentUser, subscribeToStoreChange } from './store-scope';
import { canUseStorage, readJson, writeJson } from './storage';

const STORAGE_NAME = 'types';

export { BOUQUET_TYPE_ID, FAVORITES_TYPE_ID, isFavoritesTypeId, isSystemTypeId };

export const isBouquetType = (type: { id: string; name: string }) => {
  const name = type.name.trim().toLowerCase();

  return type.id === BOUQUET_TYPE_ID || name === 'букет' || name === 'букеты';
};

let cachedStoreId: string | null = null;
let cachedTypes: ProductType[] | null = null;

const normalizeTypes = (types: ProductType[]): ProductType[] => {
  const customTypes = types
    .filter((type) => !isSystemTypeId(type.id))
    .map((type) => ({ id: type.id, name: type.name }));

  return [...DEFAULT_PRODUCT_TYPES, ...customTypes];
};

const persistTypes = (storeId: string, types: ProductType[]): ProductType[] => {
  const updated = normalizeTypes(types);
  writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), updated);
  cachedStoreId = storeId;
  cachedTypes = updated;

  return updated;
};

export const typeService = {
  getTypes: (): ProductType[] => {
    if (!canUseStorage()) return DEFAULT_PRODUCT_TYPES;

    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return DEFAULT_PRODUCT_TYPES;
    if (cachedTypes && cachedStoreId === storeId) return cachedTypes;

    const key = buildStoreStorageKey(STORAGE_NAME, storeId);
    const stored = window.localStorage.getItem(key);
    if (!stored) {
      return persistTypes(storeId, DEFAULT_PRODUCT_TYPES);
    }

    const parsed = readJson<ProductType[]>(key, DEFAULT_PRODUCT_TYPES);

    return persistTypes(storeId, Array.isArray(parsed) ? parsed : DEFAULT_PRODUCT_TYPES);
  },

  addType: (name: string): ProductType => {
    const storeId = getActiveStoreIdForCurrentUser();
    const types = typeService.getTypes();
    const newType: ProductType = { id: crypto.randomUUID(), name };

    if (storeId) {
      persistTypes(storeId, [...types, newType]);
    }

    return newType;
  },

  updateType: (id: string, newName: string): void => {
    if (isSystemTypeId(id)) return;

    const storeId = getActiveStoreIdForCurrentUser();
    const types = typeService.getTypes();

    if (storeId) {
      persistTypes(
        storeId,
        types.map((t) => (t.id === id ? { ...t, name: newName } : t)),
      );
    }
  },

  deleteType: (id: string): void => {
    if (isSystemTypeId(id)) return;

    const storeId = getActiveStoreIdForCurrentUser();
    const types = typeService.getTypes();

    if (storeId) {
      persistTypes(
        storeId,
        types.filter((t) => t.id !== id),
      );
    }
  },
};

export const subscribeToTypes = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('types-updated', callback);
  const unsubscribeStore = subscribeToStoreChange(callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('types-updated', callback);
    unsubscribeStore();
  };
};
