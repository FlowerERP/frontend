import { Bouquet } from '../types';

const STORAGE_KEY = 'flower-shop-bouquets';
let cachedBouquets: Bouquet[] | null = null;

export const bouquetService = {
  getBouquets: (): Bouquet[] => {
    if (typeof window === 'undefined') return [];
    if (cachedBouquets) return cachedBouquets;

    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      cachedBouquets = [];
      return cachedBouquets;
    }
    cachedBouquets = JSON.parse(stored);
    return cachedBouquets!;
  },

  addBouquet: (bouquet: Omit<Bouquet, 'id' | 'createdAt'>): Bouquet => {
    const bouquets = bouquetService.getBouquets();
    const newBouquet: Bouquet = {
      ...bouquet,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    const updated = [...bouquets, newBouquet];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedBouquets = updated;
    return newBouquet;
  },

  deleteBouquet: (id: string): void => {
    const bouquets = bouquetService.getBouquets();
    const updated = bouquets.filter((b) => b.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedBouquets = updated;
  },
};

export const subscribeToBouquets = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('bouquets-updated', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('bouquets-updated', callback);
  };
};