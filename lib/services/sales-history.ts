import { SaleRecord } from '../types';

const STORAGE_KEY = 'flower-shop-sales-history';
let cachedHistory: SaleRecord[] | null = null;

export const salesHistoryService = {
  getHistory: (): SaleRecord[] => {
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

  addSale: (amount: number, itemsCount: number): void => {
    const history = salesHistoryService.getHistory();
    const newRecord: SaleRecord = {
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      totalAmount: amount,
      itemsCount,
    };
    const updated = [newRecord, ...history]; // Новые сверху
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedHistory = updated;
  }
};

export const subscribeToSalesHistory = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('sales-history-updated', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('sales-history-updated', callback);
  };
};