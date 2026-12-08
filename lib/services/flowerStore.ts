import { Flower } from '../types';
import { flowerService } from './flowers';

const listeners = new Set<() => void>();
let cachedFlowers: Flower[] | null = null;

// 👇 Создаем константу для сервера один раз
const EMPTY_ARRAY: Flower[] = []; 

export const flowerStore = {
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot: (): Flower[] => {
    if (!cachedFlowers) {
      cachedFlowers = flowerService.getFlowers();
    }
    return cachedFlowers;
  },
  
  // 👇 Возвращаем закэшированный пустой массив
  getServerSnapshot: (): Flower[] => {
    return EMPTY_ARRAY;
  },
  
  addFlower: (data: Omit<Flower, 'id' | 'createdAt' | 'popularity'>) => {
    flowerService.addFlower({ ...data, popularity: 0 });
    cachedFlowers = flowerService.getFlowers();
    listeners.forEach((l) => l());
  },
  deleteFlower: (id: string) => {
    flowerService.deleteFlower(id);
    cachedFlowers = flowerService.getFlowers();
    listeners.forEach((l) => l());
  },
  restock: (purchases: { id: string; amount: number }[]) => {
    const flowers = flowerService.getFlowers();
    const updated = flowers.map((f) => {
      const purchase = purchases.find((p) => p.id === f.id);
      if (purchase) {
        return { 
          ...f, 
          stock: f.stock + purchase.amount,
          popularity: f.popularity + 1,
        };
      }
      return f;
    });
    localStorage.setItem('flower-shop-assortment', JSON.stringify(updated));
    cachedFlowers = updated;
    listeners.forEach((l) => l());
  },
};