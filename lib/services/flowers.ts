import { Flower } from '../types';
import { INITIAL_FLOWERS } from '../mock-data';

const STORAGE_KEY = 'flower-shop-assortment';
let cachedFlowers: Flower[] | null = null;

export const flowerService = {
  getFlowers: (): Flower[] => {
    if (typeof window === 'undefined') return INITIAL_FLOWERS;
    if (cachedFlowers) return cachedFlowers;

    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_FLOWERS));
      cachedFlowers = INITIAL_FLOWERS;
      return INITIAL_FLOWERS;
    }
    cachedFlowers = JSON.parse(stored);
    return cachedFlowers!;
  },

  addFlower: (flower: Omit<Flower, 'id' | 'createdAt' | 'popularity'> & { popularity?: number }): Flower => {
    const flowers = flowerService.getFlowers();
    const newFlower: Flower = {
      ...flower,
      id: crypto.randomUUID(),
      popularity: flower.popularity ?? 0,
      createdAt: new Date().toISOString(),
    };
    const updated = [...flowers, newFlower];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedFlowers = updated;
    return newFlower;
  },

  updateFlower: (id: string, updates: Partial<Flower>): void => {
    const flowers = flowerService.getFlowers();
    const updated = flowers.map((f) => (f.id === id ? { ...f, ...updates } : f));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedFlowers = updated;
  },

  deleteFlower: (id: string): void => {
    const flowers = flowerService.getFlowers();
    const updated = flowers.filter((f) => f.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedFlowers = updated;
  },

  // Увеличиваем популярность при продаже/закупке
  incrementPopularity: (ids: string[]): void => {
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedFlowers = updated;
  },

  clearTypeFromFlowers: (typeId: string): void => {
    const flowers = flowerService.getFlowers();
    const updated = flowers.map((f) => {
      if (f.typeId === typeId) {
        return { ...f, typeId: '' };
      }
      return f;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedFlowers = updated;
  },
};

export const subscribeToFlowers = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('flowers-updated', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('flowers-updated', callback);
  };
};