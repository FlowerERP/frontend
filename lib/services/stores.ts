import { Store, Role } from '../types';
import { canUseStorage, readJson, storageKey, writeJson } from './storage';

const STORES_KEY = storageKey('stores');
const ACTIVE_STORE_PREFIX = storageKey('active-store:');
const STORE_DATA_PREFIX = storageKey('store:');

let cachedStores: Store[] | null = null;

const readStores = (): Store[] => {
  if (cachedStores) return cachedStores;

  const parsed = readJson<Store[]>(STORES_KEY, []);
  cachedStores = Array.isArray(parsed) ? parsed : [];

  return cachedStores;
};

const writeStores = (stores: Store[]): void => {
  cachedStores = stores;
  writeJson(STORES_KEY, stores);

  if (canUseStorage()) {
    window.dispatchEvent(new Event('stores-updated'));
    window.dispatchEvent(new Event('store-changed'));
  }
};

export const getStoresSnapshot = (): Store[] => readStores();

export const getStoreById = (id: string): Store | undefined => {
  return readStores().find((store) => store.id === id);
};

export const getStoresByOwner = (ownerId: string): Store[] => {
  return readStores().filter((store) => store.ownerId === ownerId);
};

export interface StoreAccessSubject {
  id: string;
  role: Role;
  ownerId?: string;
  storeIds?: string[];
}

export const getStoresForUser = (user: StoreAccessSubject): Store[] => {
  if (user.role === 'owner') {
    return getStoresByOwner(user.id);
  }

  const assigned = new Set(user.storeIds ?? []);

  return readStores().filter(
    (store) => store.ownerId === user.ownerId && assigned.has(store.id),
  );
};

export const addStore = (input: { ownerId: string; name: string; address?: string }): Store => {
  const name = input.name.trim();
  if (!name) {
    throw new Error('Укажите название магазина');
  }

  const stores = readStores();
  const normalizedName = name.toLowerCase();
  const hasDuplicate = stores.some(
    (store) => store.ownerId === input.ownerId && store.name.trim().toLowerCase() === normalizedName,
  );

  if (hasDuplicate) {
    throw new Error('Магазин с таким названием уже существует');
  }

  const newStore: Store = {
    id: crypto.randomUUID(),
    ownerId: input.ownerId,
    name,
    address: input.address?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  writeStores([...stores, newStore]);

  return newStore;
};

export const updateStore = (
  id: string,
  updates: Partial<Pick<Store, 'name' | 'address'>>,
): Store => {
  const stores = readStores();
  const store = stores.find((item) => item.id === id);
  if (!store) {
    throw new Error('Магазин не найден');
  }

  const nextName = updates.name !== undefined ? updates.name.trim() : store.name;
  if (!nextName) {
    throw new Error('Укажите название магазина');
  }

  const hasDuplicate = stores.some(
    (item) =>
      item.id !== id &&
      item.ownerId === store.ownerId &&
      item.name.trim().toLowerCase() === nextName.toLowerCase(),
  );

  if (hasDuplicate) {
    throw new Error('Магазин с таким названием уже существует');
  }

  const updatedStore: Store = {
    ...store,
    name: nextName,
    address: updates.address !== undefined ? updates.address.trim() || undefined : store.address,
  };

  writeStores(stores.map((item) => (item.id === id ? updatedStore : item)));

  return updatedStore;
};

const removeStoreData = (storeId: string): void => {
  if (!canUseStorage()) return;

  const prefix = `${STORE_DATA_PREFIX}${storeId}:`;
  const keysToRemove: string[] = [];

  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (key && key.startsWith(prefix)) {
      keysToRemove.push(key);
    }
  }

  keysToRemove.forEach((key) => window.localStorage.removeItem(key));
};

export const deleteStore = (id: string): void => {
  const stores = readStores();
  const store = stores.find((item) => item.id === id);
  if (!store) {
    throw new Error('Магазин не найден');
  }

  const ownerStores = stores.filter((item) => item.ownerId === store.ownerId);
  if (ownerStores.length <= 1) {
    throw new Error('Нельзя удалить единственный магазин');
  }

  writeStores(stores.filter((item) => item.id !== id));
  removeStoreData(id);
};

export const getActiveStoreId = (userId: string): string | null => {
  if (!canUseStorage()) return null;

  return window.localStorage.getItem(`${ACTIVE_STORE_PREFIX}${userId}`);
};

export const setActiveStore = (userId: string, storeId: string): void => {
  if (!canUseStorage()) return;

  const key = `${ACTIVE_STORE_PREFIX}${userId}`;
  if (window.localStorage.getItem(key) === storeId) return;

  window.localStorage.setItem(key, storeId);
  window.dispatchEvent(new Event('store-changed'));
};

export const resolveActiveStoreId = (stores: Store[], userId: string): string | null => {
  if (stores.length === 0) return null;

  const current = getActiveStoreId(userId);
  if (current && stores.some((store) => store.id === current)) {
    return current;
  }

  const fallback = stores[0].id;
  setActiveStore(userId, fallback);

  return fallback;
};

export const subscribeToStores = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('stores-updated', callback);
  window.addEventListener('store-changed', callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('stores-updated', callback);
    window.removeEventListener('store-changed', callback);
  };
};
