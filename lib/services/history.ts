import { OperationItem, OperationRecord, OperationType, PaymentMethod } from '../types';
import { getCachedSessionUser } from './auth';
import {
  buildStoreStorageKey,
  getActiveStoreIdForCurrentUser,
  subscribeToStoreChange,
} from './store-scope';
import { canUseStorage, readJson, writeJson } from './storage';

const STORAGE_NAME = 'history';
const EMPTY_HISTORY: OperationRecord[] = [];
const MOCK_RECORD_PREFIX = 'mock-';

export interface AddRecordOptions {
  date?: string | Date;
  isArchived?: boolean;
  paymentMethod?: PaymentMethod;
}

const sortRecordsByDateDesc = (records: OperationRecord[]): OperationRecord[] => {
  return [...records].sort(
    (left, right) => new Date(right.date).getTime() - new Date(left.date).getTime(),
  );
};

const historyCache = new Map<string, OperationRecord[]>();

const loadHistory = (storeId: string): OperationRecord[] => {
  const key = buildStoreStorageKey(STORAGE_NAME, storeId);
  const stored = window.localStorage.getItem(key);

  if (!stored) {
    historyCache.set(storeId, EMPTY_HISTORY);
    return EMPTY_HISTORY;
  }

  const parsed = readJson<OperationRecord[]>(key, []);
  const records = Array.isArray(parsed) ? parsed : [];
  // Убираем демо-операции из данных прежних версий приложения.
  const cleaned = records.filter((record) => !record.id.startsWith(MOCK_RECORD_PREFIX));

  if (cleaned.length !== records.length) {
    writeJson(key, cleaned);
  }

  historyCache.set(storeId, cleaned);

  return cleaned;
};

export const historyService = {
  getHistory: (storeId?: string): OperationRecord[] => {
    if (!canUseStorage()) return EMPTY_HISTORY;

    const targetStoreId = storeId ?? getActiveStoreIdForCurrentUser();
    if (!targetStoreId) return EMPTY_HISTORY;

    const cached = historyCache.get(targetStoreId);
    if (cached) return cached;

    return loadHistory(targetStoreId);
  },

  getRecordById: (id: string, storeId?: string): OperationRecord | undefined => {
    return historyService.getHistory(storeId).find((record) => record.id === id);
  },

  addRecord: (
    type: OperationType,
    amount: number,
    itemsCount: number,
    items?: OperationItem[],
    discountPercent?: number,
    options?: AddRecordOptions,
  ): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return;

    const history = historyService.getHistory(storeId);
    const currentUser = getCachedSessionUser();
    const requestedDate = options?.date ? new Date(options.date) : new Date();
    const recordDate = Number.isNaN(requestedDate.getTime()) ? new Date() : requestedDate;
    const newRecord: OperationRecord = {
      id: crypto.randomUUID(),
      type,
      date: recordDate.toISOString(),
      amount,
      itemsCount,
      items,
      ...(discountPercent !== undefined ? { discountPercent } : {}),
      ...(options?.paymentMethod ? { paymentMethod: options.paymentMethod } : {}),
      storeId,
      employeeId: currentUser?.id,
      employeeName: currentUser
        ? `${currentUser.firstName} ${currentUser.lastName}`.trim()
        : undefined,
      ...(options?.isArchived ? { isArchived: true } : {}),
    };

    const updated = sortRecordsByDateDesc([newRecord, ...history]);
    writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), updated);
    historyCache.set(storeId, updated);
    window.dispatchEvent(new Event('history-updated'));
  },

  updateRecord: (id: string, updates: Partial<OperationRecord>): OperationRecord | null => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return null;

    const history = historyService.getHistory(storeId);
    const index = history.findIndex((record) => record.id === id);
    if (index === -1) return null;

    const currentRecord = history[index];
    const updatedRecord: OperationRecord = { ...currentRecord, ...updates, id: currentRecord.id };
    const updated = history.map((record, recordIndex) => {
      return recordIndex === index ? updatedRecord : record;
    });

    writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), updated);
    historyCache.set(storeId, updated);
    window.dispatchEvent(new Event('history-updated'));

    return updatedRecord;
  },

  deleteRecord: (id: string): boolean => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return false;

    const history = historyService.getHistory(storeId);
    const updated = history.filter((record) => record.id !== id);
    if (updated.length === history.length) return false;

    writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), updated);
    historyCache.set(storeId, updated);
    window.dispatchEvent(new Event('history-updated'));

    return true;
  },
};

export const subscribeToHistory = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('history-updated', callback);
  const unsubscribeStore = subscribeToStoreChange(callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('history-updated', callback);
    unsubscribeStore();
  };
};
