import { OperationRecord, Store } from '../types';

export type StatsPeriod = 'day' | 'week' | 'month' | 'year';

export interface StatsMetrics {
  revenue: number;
  checks: number;
  avgCheck: number;
  purchaseCost: number;
  purchaseCount: number;
  profit: number;
  operations: number;
}

export interface TimelinePoint {
  date: string;
  sales: number;
  purchases: number;
  [key: string]: string | number;
}

export interface EmployeeBreakdownRow {
  employeeId: string;
  employeeName: string;
  sales: number;
  purchases: number;
  profit: number;
  operations: number;
}

export interface StoreBreakdownRow extends StatsMetrics {
  storeId: string;
  storeName: string;
  storeAddress?: string;
  isActive: boolean;
}

const UNKNOWN_EMPLOYEE_NAME = 'Не указан';

export const filterHistoryByPeriod = (
  history: OperationRecord[],
  period: StatsPeriod,
): OperationRecord[] => {
  const now = new Date();
  const startDate = new Date();

  if (period === 'day') startDate.setHours(0, 0, 0, 0);
  if (period === 'week') startDate.setDate(now.getDate() - 7);
  if (period === 'month') startDate.setMonth(now.getMonth() - 1);
  if (period === 'year') startDate.setFullYear(now.getFullYear() - 1);

  return history.filter((record) => new Date(record.date) >= startDate);
};

const getSaleCost = (record: OperationRecord): number => {
  return (record.items ?? []).reduce(
    (sum, item) => sum + (item.purchasePrice ?? 0) * item.quantity,
    0,
  );
};

export const calculateMetrics = (history: OperationRecord[]): StatsMetrics => {
  let revenue = 0;
  let checks = 0;
  let purchaseCost = 0;
  let purchaseCount = 0;
  let profit = 0;

  history.forEach((record) => {
    if (record.type === 'sale') {
      revenue += record.amount;
      checks += 1;
      profit += record.amount - getSaleCost(record);
    }

    if (record.type === 'purchase') {
      purchaseCost += record.amount;
      purchaseCount += 1;
    }
  });

  return {
    revenue,
    checks,
    avgCheck: checks > 0 ? revenue / checks : 0,
    purchaseCost,
    purchaseCount,
    profit,
    operations: history.length,
  };
};

export const buildTimeline = (
  history: OperationRecord[],
  period: StatsPeriod,
): TimelinePoint[] => {
  const grouped: Record<string, TimelinePoint> = {};

  history.forEach((record) => {
    const date = new Date(record.date);
    const key = period === 'year'
      ? date.toLocaleDateString('ru-RU', { month: 'short', year: 'numeric' })
      : date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });

    if (!grouped[key]) grouped[key] = { date: key, sales: 0, purchases: 0 };

    if (record.type === 'sale') grouped[key].sales += record.amount;
    if (record.type === 'purchase') grouped[key].purchases += record.amount;
  });

  return Object.values(grouped).reverse();
};

export const calculateEmployeeBreakdown = (
  history: OperationRecord[],
): EmployeeBreakdownRow[] => {
  const rows: Record<string, EmployeeBreakdownRow> = {};

  history.forEach((record) => {
    const employeeId = record.employeeId ?? 'unknown';
    const employeeName = record.employeeName ?? UNKNOWN_EMPLOYEE_NAME;

    if (!rows[employeeId]) {
      rows[employeeId] = {
        employeeId,
        employeeName,
        sales: 0,
        purchases: 0,
        profit: 0,
        operations: 0,
      };
    }

    const row = rows[employeeId];
    row.operations += 1;

    if (record.type === 'sale') {
      row.sales += record.amount;
      row.profit += record.amount - getSaleCost(record);
    }

    if (record.type === 'purchase') {
      row.purchases += record.amount;
    }
  });

  return Object.values(rows).sort((a, b) => b.sales - a.sales);
};

export const calculateStoreBreakdown = (
  stores: Store[],
  activeStoreId: string | null,
  getStoreHistory: (storeId: string) => OperationRecord[],
): StoreBreakdownRow[] => {
  return stores
    .map((store) => ({
      storeId: store.id,
      storeName: store.name,
      storeAddress: store.address,
      isActive: store.id === activeStoreId,
      ...calculateMetrics(getStoreHistory(store.id)),
    }))
    .sort((a, b) => b.revenue - a.revenue);
};
