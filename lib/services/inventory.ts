import { buildStoreStorageKey, getActiveStoreIdForCurrentUser, subscribeToStoreChange } from './store-scope';
import { canUseStorage, readJson, writeJson } from './storage';

// Храним в формате: { [flowerId]: quantity }
type Inventory = Record<string, number>;

const EMPTY_INVENTORY: Inventory = {};

const STORAGE_NAME = 'inventory';

let cachedStoreId: string | null = null;
let cachedInventory: Inventory | null = null;

const persistInventory = (storeId: string, inventory: Inventory): void => {
  writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), inventory);
  cachedStoreId = storeId;
  cachedInventory = inventory;
};

export const inventoryService = {
  getInventory: (): Inventory => {
    if (!canUseStorage()) return EMPTY_INVENTORY;

    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return EMPTY_INVENTORY;
    if (cachedInventory && cachedStoreId === storeId) return cachedInventory;

    const key = buildStoreStorageKey(STORAGE_NAME, storeId);
    const stored = window.localStorage.getItem(key);
    if (!stored) {
      cachedStoreId = storeId;
      cachedInventory = EMPTY_INVENTORY;
      return cachedInventory;
    }

    const parsed = readJson<Inventory>(key, {});
    cachedStoreId = storeId;
    cachedInventory = parsed && typeof parsed === 'object' ? parsed : EMPTY_INVENTORY;

    return cachedInventory;
  },

  // Получить остаток конкретного товара
  getStock: (flowerId: string): number => {
    const inv = inventoryService.getInventory();

    return inv[flowerId] || 0;
  },

  // Изменить остаток (для закупок или продаж)
  updateStock: (flowerId: string, delta: number): void => {
    inventoryService.updateStockBatch({ [flowerId]: delta });
  },

  // Применяет несколько изменений остатков одним сохранением и одним событием.
  updateStockBatch: (deltas: Record<string, number>): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return;

    const entries = Object.entries(deltas).filter(([, delta]) => delta !== 0);
    if (entries.length === 0) return;

    const inv = inventoryService.getInventory();
    const updated = { ...inv };

    entries.forEach(([flowerId, delta]) => {
      const current = updated[flowerId] || 0;
      updated[flowerId] = Math.max(0, current + delta); // Не уходим в минус
    });

    persistInventory(storeId, updated);
    window.dispatchEvent(new Event('inventory-updated'));
  },

  // Полный сброс склада активного магазина (для кнопки в настройках)
  clearAllStock: (): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return;

    persistInventory(storeId, {});
    window.dispatchEvent(new Event('inventory-updated'));
  },
};

export const subscribeToInventory = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('inventory-updated', callback);
  const unsubscribeStore = subscribeToStoreChange(callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('inventory-updated', callback);
    unsubscribeStore();
  };
};
