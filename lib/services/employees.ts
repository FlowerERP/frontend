import { Store, User } from '../types';
import { getUsersSnapshot, updateUser } from './auth';

export const getEmployeesByOwner = (ownerId: string): User[] => {
  return getUsersSnapshot().filter(
    (user) => user.role === 'florist' && user.ownerId === ownerId,
  );
};

export const getEmployeesByStore = (ownerId: string, storeId: string): User[] => {
  return getEmployeesByOwner(ownerId).filter((user) => (user.storeIds ?? []).includes(storeId));
};

export const setEmployeeStores = (
  employeeId: string,
  storeIds: string[],
  ownerStores: Store[],
): void => {
  const allowedIds = new Set(ownerStores.map((store) => store.id));
  const nextStoreIds = Array.from(new Set(storeIds.filter((id) => allowedIds.has(id))));

  updateUser(employeeId, { storeIds: nextStoreIds });
};
