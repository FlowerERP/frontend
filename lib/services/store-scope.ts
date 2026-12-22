import { STORAGE_PREFIX } from './storage';
import { getCachedSessionUser } from './auth';
import { getActiveStoreId, getStoresForUser } from './stores';

export const buildStoreStorageKey = (name: string, storeId?: string): string => {
  return `${STORAGE_PREFIX}store:${storeId || 'none'}:${name}`;
};

export const getActiveStoreIdForCurrentUser = (): string => {
  const user = getCachedSessionUser();
  if (!user) return '';

  const activeStoreId = getActiveStoreId(user.id);
  const stores = getStoresForUser(user);

  if (activeStoreId && stores.some((store) => store.id === activeStoreId)) {
    return activeStoreId;
  }

  return stores[0]?.id ?? '';
};

export const getStoreStorageKey = (name: string): string => {
  return buildStoreStorageKey(name, getActiveStoreIdForCurrentUser());
};

export const subscribeToStoreChange = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('store-changed', callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('store-changed', callback);
  };
};
