import { PurchaseRequest, RequestItem } from '../types';
import {
  buildStoreStorageKey,
  getActiveStoreIdForCurrentUser,
  subscribeToStoreChange,
} from './store-scope';
import { canUseStorage, readJson, removeStorage, writeJson } from './storage';

const ACTIVE_NAME = 'active-request';
const HISTORY_NAME = 'request-history';
const EMPTY_REQUESTS: PurchaseRequest[] = [];

let cachedStoreId: string | null = null;
let cachedActive: PurchaseRequest | null = null;
let cachedHistory: PurchaseRequest[] | null = null;

const calculateTotal = (items: RequestItem[]) => {
  return items.reduce((sum, item) => sum + item.customPrice * item.quantity, 0);
};

const ensureCache = (): string | null => {
  if (!canUseStorage()) return null;

  const storeId = getActiveStoreIdForCurrentUser();
  if (!storeId) return null;

  if (cachedStoreId !== storeId) {
    cachedStoreId = storeId;
    cachedActive = readJson<PurchaseRequest | null>(
      buildStoreStorageKey(ACTIVE_NAME, storeId),
      null,
    );
    const storedHistory = readJson<PurchaseRequest[]>(
      buildStoreStorageKey(HISTORY_NAME, storeId),
      [],
    );
    cachedHistory = Array.isArray(storedHistory) ? storedHistory : [];
  }

  return storeId;
};

export const requestService = {
  getActiveRequest: (): PurchaseRequest | null => {
    const storeId = ensureCache();
    if (!storeId) return null;

    return cachedActive;
  },

  saveActiveRequest: (items: RequestItem[]): void => {
    const storeId = ensureCache();
    if (!storeId) return;

    const request: PurchaseRequest = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      status: 'active',
      totalAmount: calculateTotal(items),
      items,
      storeId,
    };
    writeJson(buildStoreStorageKey(ACTIVE_NAME, storeId), request);
    cachedActive = request;
  },

  completeRequest: (): void => {
    const storeId = ensureCache();
    if (!storeId || !cachedActive) return;

    const completed: PurchaseRequest = {
      ...cachedActive,
      status: 'completed',
      completedAt: new Date().toISOString(),
    };

    const history = requestService.getHistory() || [];
    const updatedHistory = [completed, ...history];
    writeJson(buildStoreStorageKey(HISTORY_NAME, storeId), updatedHistory);
    cachedHistory = updatedHistory;

    removeStorage(buildStoreStorageKey(ACTIVE_NAME, storeId));
    cachedActive = null;
  },

  clearActiveRequest: (): void => {
    const storeId = ensureCache();
    if (!storeId) return;

    removeStorage(buildStoreStorageKey(ACTIVE_NAME, storeId));
    cachedActive = null;
  },

  getHistory: (): PurchaseRequest[] => {
    const storeId = ensureCache();
    if (!storeId) return EMPTY_REQUESTS;

    return cachedHistory ?? EMPTY_REQUESTS;
  },
};

export const subscribeToRequest = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('request-updated', callback);
  const unsubscribeStore = subscribeToStoreChange(callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('request-updated', callback);
    unsubscribeStore();
  };
};
