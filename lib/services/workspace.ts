import { OperationRecord, SessionUser, User } from '../types';
import { getCachedSessionUser, getUsersSnapshot, updateUser } from './auth';
import {
  getStoresByOwner,
  getStoresForUser,
  resolveActiveStoreId,
} from './stores';
import { buildStoreStorageKey } from './store-scope';
import { canUseStorage, storageKey } from './storage';

const MIGRATED_FLAG_PREFIX = storageKey('migrated:');

// Старые ключи localStorage (до появления магазинов) и их имена в namespace магазина.
const LEGACY_KEYS: Record<string, string> = {
  'flower-shop-assortment': 'assortment',
  'flower-shop-bouquets': 'bouquets',
  'flower-shop-types': 'types',
  'flower-shop-inventory': 'inventory',
  'flower-shop-history': 'history',
  'flower-shop-active-request': 'active-request',
  'flower-shop-request-history': 'request-history',
};

const getMigrationFlagKey = (ownerId: string): string => `${MIGRATED_FLAG_PREFIX}${ownerId}`;

const getOwnerDisplayName = (owner: User): string => {
  return `${owner.firstName} ${owner.lastName}`.trim();
};

const migrateLegacyHistory = (raw: string, storeId: string, owner: User): string => {
  try {
    const parsed = JSON.parse(raw) as OperationRecord[];
    if (!Array.isArray(parsed)) return raw;

    const ownerName = getOwnerDisplayName(owner);
    const migrated = parsed.map((record) => ({
      ...record,
      storeId: record.storeId ?? storeId,
      employeeId: record.employeeId ?? owner.id,
      employeeName: record.employeeName ?? ownerName,
    }));

    return JSON.stringify(migrated);
  } catch (error) {
    console.error('Не удалось перенести историю операций в магазин', error);
    return raw;
  }
};

const migrateLegacyData = (owner: User, storeId: string): void => {
  if (!canUseStorage()) return;

  const flagKey = getMigrationFlagKey(owner.id);
  if (window.localStorage.getItem(flagKey)) return;

  try {
    Object.entries(LEGACY_KEYS).forEach(([legacyKey, scopedName]) => {
      const raw = window.localStorage.getItem(legacyKey);
      if (raw === null) return;

      const targetKey = buildStoreStorageKey(scopedName, storeId);
      if (window.localStorage.getItem(targetKey) !== null) return;

      const value = scopedName === 'history' ? migrateLegacyHistory(raw, storeId, owner) : raw;
      window.localStorage.setItem(targetKey, value);
    });

    window.localStorage.setItem(flagKey, new Date().toISOString());
    Object.keys(LEGACY_KEYS).forEach((legacyKey) => {
      window.localStorage.removeItem(legacyKey);
    });
  } catch (error) {
    console.error('Не удалось выполнить миграцию данных магазина', error);
  }
};

const syncEmployeeAssignments = (user: SessionUser): void => {
  if (!user.ownerId) return;

  const ownerStores = getStoresByOwner(user.ownerId);
  const validIds = new Set(ownerStores.map((store) => store.id));
  const registryUser = getUsersSnapshot().find((item) => item.id === user.id);
  if (!registryUser) return;

  const currentIds = registryUser.storeIds ?? [];
  const filteredIds = currentIds.filter((id) => validIds.has(id));

  if (filteredIds.length !== currentIds.length) {
    updateUser(user.id, { storeIds: filteredIds });
  }
};

/**
 * Подготавливает контекст пользователя после входа: переносит старые данные
 * в первый магазин владельца и выбирает активный магазин. Магазины автоматически
 * не создаются — первый магазин владелец создаёт сам.
 */
export const syncWorkspace = (): void => {
  if (!canUseStorage()) return;

  const user = getCachedSessionUser();
  if (!user) return;

  if (user.role === 'owner') {
    const ownerStores = getStoresByOwner(user.id);
    const registryUser = getUsersSnapshot().find((item) => item.id === user.id);

    if (ownerStores.length > 0 && registryUser) {
      migrateLegacyData(registryUser, ownerStores[0].id);
    }
  } else {
    syncEmployeeAssignments(user);
  }

  const stores = getStoresForUser(user);
  resolveActiveStoreId(stores, user.id);
};
