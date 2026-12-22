import { OperationRecord } from '../types';

export interface ProductHourlySalesPoint {
  hour: number;
  label: string;
  quantity: number;
  revenue: number;
  [key: string]: string | number;
}

export interface ProductHourlySalesSummary {
  points: ProductHourlySalesPoint[];
  totalQuantity: number;
  totalRevenue: number;
  peakHour: ProductHourlySalesPoint | null;
}

const HOURS_IN_DAY = 24;

const createEmptyPoints = (): ProductHourlySalesPoint[] => {
  return Array.from({ length: HOURS_IN_DAY }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}:00`,
    quantity: 0,
    revenue: 0,
  }));
};

export const buildProductHourlySales = (
  history: OperationRecord[],
  productId: string,
): ProductHourlySalesSummary => {
  const points = createEmptyPoints();

  history.forEach((record) => {
    if (record.type !== 'sale' || !record.items) return;

    const matchingItems = record.items.filter((item) => item.id === productId);
    if (matchingItems.length === 0) return;

    const hour = new Date(record.date).getHours();
    if (!Number.isFinite(hour) || hour < 0 || hour >= HOURS_IN_DAY) return;

    matchingItems.forEach((item) => {
      const quantity = item.quantity || 0;

      points[hour].quantity += quantity;
      points[hour].revenue += (item.price || 0) * quantity;
    });
  });

  const totalQuantity = points.reduce((sum, point) => sum + point.quantity, 0);
  const totalRevenue = points.reduce((sum, point) => sum + point.revenue, 0);
  const peakHour =
    totalQuantity > 0
      ? points.reduce((best, point) => (point.quantity > best.quantity ? point : best), points[0])
      : null;

  return {
    points,
    totalQuantity,
    totalRevenue,
    peakHour,
  };
};
