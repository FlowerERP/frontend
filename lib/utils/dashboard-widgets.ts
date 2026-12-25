import {
  DashboardWidgetId,
  DashboardWidgetSize,
  DashboardWidgetSizes,
  OperationRecord,
  Reminder,
} from '../types';
import { toISODate } from './schedule';

export interface DashboardWidgetMeta {
  id: DashboardWidgetId;
  title: string;
}

export const DASHBOARD_WIDGETS: DashboardWidgetMeta[] = [
  { id: 'sales-today', title: 'Продажи за сегодня' },
  { id: 'purchases-today', title: 'Закупки за сегодня' },
  { id: 'stock-list', title: 'Остатки на складе' },
  { id: 'profit', title: 'Прибыль' },
  { id: 'popular-today', title: 'Популярные сегодня' },
  { id: 'recent-sales', title: 'Последние продажи' },
  { id: 'planned-orders', title: 'Запланированные заказы' },
  { id: 'revenue-comparison', title: 'Сравнение выручки' },
];

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetId[] = [
  'sales-today',
  'purchases-today',
  'stock-list',
  'profit',
  'popular-today',
  'recent-sales',
];

export interface DashboardWidgetSizeMeta {
  id: DashboardWidgetSize;
  title: string;
}

export const DASHBOARD_WIDGET_SIZES: DashboardWidgetSizeMeta[] = [
  { id: 'square', title: 'Квадратный' },
  { id: 'wide', title: 'Вытянутый' },
  { id: 'large', title: 'Большой прямоугольник' },
];

export const DEFAULT_WIDGET_SIZE: DashboardWidgetSize = 'square';
export const DEFAULT_WIDGET_SIZES: DashboardWidgetSizes = {};

const WIDGET_IDS = new Set<string>(DASHBOARD_WIDGETS.map((widget) => widget.id));
const WIDGET_SIZE_IDS = new Set<string>(DASHBOARD_WIDGET_SIZES.map((size) => size.id));

export const isDashboardWidgetId = (value: unknown): value is DashboardWidgetId => {
  return typeof value === 'string' && WIDGET_IDS.has(value);
};

export const isDashboardWidgetSize = (value: unknown): value is DashboardWidgetSize => {
  return typeof value === 'string' && WIDGET_SIZE_IDS.has(value);
};

export const normalizeWidgetSizes = (value: unknown): DashboardWidgetSizes => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};

  const result: DashboardWidgetSizes = {};

  Object.entries(value).forEach(([key, size]) => {
    if (isDashboardWidgetId(key) && isDashboardWidgetSize(size)) {
      result[key] = size;
    }
  });

  return result;
};

export const normalizeWidgetList = (value: unknown[]): DashboardWidgetId[] => {
  const result: DashboardWidgetId[] = [];

  value.forEach((item) => {
    if (isDashboardWidgetId(item) && !result.includes(item)) {
      result.push(item);
    }
  });

  return result;
};

export const getDashboardWidgetTitle = (id: DashboardWidgetId): string => {
  return DASHBOARD_WIDGETS.find((widget) => widget.id === id)?.title ?? '';
};

export const getHiddenDashboardWidgets = (
  visibleWidgets: DashboardWidgetId[],
): DashboardWidgetMeta[] => {
  return DASHBOARD_WIDGETS.filter((widget) => !visibleWidgets.includes(widget.id));
};

export type RevenueComparisonPeriod = 'day' | 'week' | 'month';

export interface RevenueComparison {
  current: number;
  lastYear: number;
  delta: number;
  percent: number | null;
}

const DAYS_BY_PERIOD: Record<RevenueComparisonPeriod, number> = {
  day: 1,
  week: 7,
  month: 30,
};

const getPeriodStart = (period: RevenueComparisonPeriod, end: Date): Date => {
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (DAYS_BY_PERIOD[period] - 1));

  return start;
};

const shiftYearBack = (date: Date): Date => {
  const shifted = new Date(date);
  shifted.setFullYear(shifted.getFullYear() - 1);

  return shifted;
};

const sumSalesInRange = (
  history: OperationRecord[],
  start: Date,
  end: Date,
): number => {
  return history.reduce((sum, record) => {
    if (record.type !== 'sale') return sum;

    const timestamp = new Date(record.date).getTime();
    if (timestamp < start.getTime() || timestamp > end.getTime()) return sum;

    return sum + record.amount;
  }, 0);
};

export const calculateRevenueComparison = (
  history: OperationRecord[],
  period: RevenueComparisonPeriod,
  now = new Date(),
): RevenueComparison => {
  const start = getPeriodStart(period, now);
  const previousStart = shiftYearBack(start);
  const previousEnd = shiftYearBack(now);

  const current = sumSalesInRange(history, start, now);
  const lastYear = sumSalesInRange(history, previousStart, previousEnd);
  const delta = current - lastYear;
  const percent = lastYear > 0 ? (delta / lastYear) * 100 : null;

  return { current, lastYear, delta, percent };
};

export const getUpcomingReminders = (
  reminders: Reminder[],
  now = new Date(),
): Reminder[] => {
  const todayKey = toISODate(now);

  return reminders
    .filter((reminder) => reminder.date >= todayKey)
    .sort((first, second) => {
      const byDate = first.date.localeCompare(second.date);
      if (byDate !== 0) return byDate;

      return first.time.localeCompare(second.time);
    });
};
