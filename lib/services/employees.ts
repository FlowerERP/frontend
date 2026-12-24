import { Store, User } from '../types';
import { getCurrentMonthRange, normalizeBaseSalary } from '../utils/salary';
import { historyService } from './history';
import { getUsersSnapshot, updateUser } from './auth';
import { getShiftsSnapshot } from './shifts';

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

export const setEmployeeBaseSalary = (employeeId: string, baseSalary: number): void => {
  updateUser(employeeId, { baseSalary: normalizeBaseSalary(baseSalary) });
};

export const getEmployeeMonthlySales = (
  employeeId: string,
  stores: Store[],
  now = new Date(),
): number => {
  const { start, end } = getCurrentMonthRange(now);
  let total = 0;

  stores.forEach((store) => {
    historyService.getHistory(store.id).forEach((record) => {
      if (record.type !== 'sale' || record.employeeId !== employeeId) return;

      const recordDate = new Date(record.date);
      if (recordDate >= start && recordDate < end) {
        total += record.amount;
      }
    });
  });

  return total;
};

export const getEmployeeMonthlyWorkedDays = (
  employeeId: string,
  now = new Date(),
): number => {
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-`;
  const workedDates = new Set<string>();

  getShiftsSnapshot().forEach((shift) => {
    if (shift.employeeId === employeeId && shift.date.startsWith(monthPrefix)) {
      workedDates.add(shift.date);
    }
  });

  return workedDates.size;
};
