import { Flower } from '../types';

const STORAGE_KEY = 'flower-shop-inventory';
// Храним в формате: { [flowerId]: quantity }
type Inventory = Record<string, number>;

let cachedInventory: Inventory | null = null;

export const inventoryService = {
    getInventory: (): Inventory => {
        if (typeof window === 'undefined') return {};
        if (cachedInventory) return cachedInventory;

        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
            cachedInventory = {};
            return cachedInventory;
        }
        cachedInventory = JSON.parse(stored);
        return cachedInventory!;
    },

    // Получить остаток конкретного товара
    getStock: (flowerId: string): number => {
        const inv = inventoryService.getInventory();
        return inv[flowerId] || 0;
    },

    // Изменить остаток (для закупок или продаж)
    updateStock: (flowerId: string, delta: number): void => {
        const inv = inventoryService.getInventory();
        const current = inv[flowerId] || 0;
        const newStock = Math.max(0, current + delta); // Не уходим в минус
        inv[flowerId] = newStock;

        localStorage.setItem(STORAGE_KEY, JSON.stringify(inv));
        cachedInventory = { ...inv };
        window.dispatchEvent(new Event('inventory-updated'));
    },

    // Полный сброс склада (для кнопки в настройках)
    clearAllStock: (): void => {
        localStorage.removeItem(STORAGE_KEY);
        cachedInventory = {};
        window.dispatchEvent(new Event('inventory-updated'));
    }
};

export const subscribeToInventory = (callback: () => void) => {
    window.addEventListener('storage', callback);
    window.addEventListener('inventory-updated', callback);
    return () => {
        window.removeEventListener('storage', callback);
        window.removeEventListener('inventory-updated', callback);
    };
};