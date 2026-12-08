import { OperationRecord, OperationType, OperationItem } from '../types';

const STORAGE_KEY = 'flower-shop-history';
let cachedHistory: OperationRecord[] | null = null;

export const historyService = {
  getHistory: (): OperationRecord[] => {
    if (typeof window === 'undefined') return [];
    if (cachedHistory) return cachedHistory;

    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      cachedHistory = [];
      return cachedHistory;
    }
    cachedHistory = JSON.parse(stored);
    return cachedHistory!;
  },

  addRecord: (type: OperationType, amount: number, itemsCount: number, items?: OperationItem[]): void => {
    const history = historyService.getHistory();
    const newRecord: OperationRecord = {
      id: crypto.randomUUID(),
      type, // <--- 'sale'
      date: new Date().toISOString(),
      amount,
      itemsCount,
      items,
    };
    const updated = [newRecord, ...history];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedHistory = updated;
  }
};


export const subscribeToHistory = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('history-updated', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('history-updated', callback);
  };
};