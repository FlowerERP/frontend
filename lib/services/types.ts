import { ProductType } from '../types';

const STORAGE_KEY = 'flower-shop-types';
let cachedTypes: ProductType[] | null = null;

const INITIAL_TYPES: ProductType[] = [];

export const typeService = {
  getTypes: (): ProductType[] => {
    if (typeof window === 'undefined') return INITIAL_TYPES;
    if (cachedTypes) return cachedTypes;

    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_TYPES));
      cachedTypes = INITIAL_TYPES;
      return INITIAL_TYPES;
    }
    cachedTypes = JSON.parse(stored);
    return cachedTypes!;
  },

  addType: (name: string): ProductType => {
    const types = typeService.getTypes();
    const newType: ProductType = { id: crypto.randomUUID(), name };
    const updated = [...types, newType];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedTypes = updated;
    return newType;
  },

  // Новый метод: обновление названия типа
  updateType: (id: string, newName: string): void => {
    const types = typeService.getTypes();
    const updated = types.map((t) => (t.id === id ? { ...t, name: newName } : t));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedTypes = updated;
  },

  // Новый метод: удаление типа
  deleteType: (id: string): void => {
    const types = typeService.getTypes();
    const updated = types.filter((t) => t.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    cachedTypes = updated;
  }
};

export const subscribeToTypes = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('types-updated', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('types-updated', callback);
  };
};