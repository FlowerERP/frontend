import { MAX_READ_NOTIFICATION_IDS } from '../../shared/constants/notifications';
import { buildStoreStorageKey, getActiveStoreIdForCurrentUser, subscribeToStoreChange } from './store-scope';
import { canUseStorage, readJson, writeJson } from './storage';

const STORAGE_NAME = 'read-notifications';
const EMPTY_READ_IDS: string[] = [];

let cachedStoreId: string | null = null;
let cachedReadIds: string[] | null = null;

const persistReadIds = (storeId: string, ids: string[]): void => {
  writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), ids);
  cachedStoreId = storeId;
  cachedReadIds = ids;
};

export const notificationReadsService = {
  getReadIds: (): string[] => {
    if (!canUseStorage()) return EMPTY_READ_IDS;

    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return EMPTY_READ_IDS;
    if (cachedReadIds && cachedStoreId === storeId) return cachedReadIds;

    const key = buildStoreStorageKey(STORAGE_NAME, storeId);
    const parsed = readJson<unknown>(key, []);
    const ids = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];

    cachedStoreId = storeId;
    cachedReadIds = ids;

    return cachedReadIds;
  },

  markRead: (id: string): void => {
    const ids = notificationReadsService.getReadIds();
    if (ids.includes(id)) return;

    notificationReadsService.markAllRead([id]);
  },

  markAllRead: (ids: string[]): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId || ids.length === 0) return;

    const current = notificationReadsService.getReadIds();
    const merged = Array.from(new Set([...current, ...ids]));
    const trimmed = merged.slice(-MAX_READ_NOTIFICATION_IDS);

    persistReadIds(storeId, trimmed);
    window.dispatchEvent(new Event('notification-reads-updated'));
  },
};

export const subscribeToNotificationReads = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('notification-reads-updated', callback);
  const unsubscribeStore = subscribeToStoreChange(callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('notification-reads-updated', callback);
    unsubscribeStore();
  };
};
