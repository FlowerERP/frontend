import { Flower } from '../types';
import { flowerService } from './flowers';
import { buildStoreStorageKey, getActiveStoreIdForCurrentUser } from './store-scope';
import { writeJson } from './storage';

const listeners = new Set<() => void>();

// 👇 Создаем константу для сервера один раз
const EMPTY_ARRAY: Flower[] = [];

const notify = () => {
  listeners.forEach((listener) => listener());
};

export const flowerStore = {
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: (): Flower[] => {
    return flowerService.getFlowers();
  },

  // 👇 Возвращаем закэшированный пустой массив
  getServerSnapshot: (): Flower[] => {
    return EMPTY_ARRAY;
  },

  addFlower: (data: Omit<Flower, 'id' | 'createdAt' | 'popularity'>) => {
    flowerService.addFlower({ ...data, popularity: 0 });
    notify();
  },
  deleteFlower: (id: string) => {
    flowerService.deleteFlower(id);
    notify();
  },
  restock: (purchases: { id: string; amount: number }[]) => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return;

    const flowers = flowerService.getFlowers();
    const updated = flowers.map((f) => {
      const purchase = purchases.find((p) => p.id === f.id);
      if (purchase) {
        return {
          ...f,
          popularity: f.popularity + 1,
        };
      }

      return f;
    });

    writeJson(buildStoreStorageKey('assortment', storeId), updated);
    notify();
  },
};
