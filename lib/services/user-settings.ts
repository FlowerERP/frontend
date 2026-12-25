import {
  DashboardWidgetId,
  DashboardWidgetSettings,
  DashboardWidgetSize,
  DashboardWidgetSizes,
  UserPageSettings,
} from '../types';
import {
  DEFAULT_DASHBOARD_WIDGETS,
  DEFAULT_WIDGET_SIZES,
  isDashboardWidgetId,
  normalizeWidgetList,
  normalizeWidgetSizes,
} from '../utils/dashboard-widgets';
import { canUseStorage, readJson, storageKey, writeJson } from './storage';

const SETTINGS_KEY = storageKey('user-settings');
const EMPTY_WIDGETS: DashboardWidgetId[] = [];

type UserSettingsTable = Record<string, UserPageSettings>;

let cachedSnapshotUserId: string | null = null;
let cachedSnapshotRaw: string | null = null;
let cachedWidgets: DashboardWidgetId[] = EMPTY_WIDGETS;

let cachedSizesSnapshotUserId: string | null = null;
let cachedSizesSnapshotRaw: string | null = null;
let cachedSizes: DashboardWidgetSizes = DEFAULT_WIDGET_SIZES;

const readTable = (): UserSettingsTable => {
  const parsed = readJson<unknown>(SETTINGS_KEY, {});

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

  return parsed as UserSettingsTable;
};

const writeTable = (table: UserSettingsTable): void => {
  writeJson(SETTINGS_KEY, table);

  if (canUseStorage()) {
    window.dispatchEvent(new Event('user-settings-updated'));
  }
};

const normalizeStoredWidgets = (value: unknown): DashboardWidgetId[] | null => {
  if (!Array.isArray(value)) return null;

  return normalizeWidgetList(value);
};

export const getDashboardWidgets = (userId: string): DashboardWidgetId[] => {
  if (!canUseStorage() || !userId) return DEFAULT_DASHBOARD_WIDGETS;

  const raw = window.localStorage.getItem(SETTINGS_KEY);
  if (cachedSnapshotUserId === userId && cachedSnapshotRaw === raw) return cachedWidgets;

  const table = readTable();
  const stored = normalizeStoredWidgets(table[userId]?.dashboard?.widgets);
  const widgets = stored ?? DEFAULT_DASHBOARD_WIDGETS;

  cachedSnapshotUserId = userId;
  cachedSnapshotRaw = raw;
  cachedWidgets = widgets;

  return widgets;
};

export const getDashboardWidgetSizes = (userId: string): DashboardWidgetSizes => {
  if (!canUseStorage() || !userId) return DEFAULT_WIDGET_SIZES;

  const raw = window.localStorage.getItem(SETTINGS_KEY);
  if (cachedSizesSnapshotUserId === userId && cachedSizesSnapshotRaw === raw) {
    return cachedSizes;
  }

  const table = readTable();
  const sizes = normalizeWidgetSizes(table[userId]?.dashboard?.sizes);

  cachedSizesSnapshotUserId = userId;
  cachedSizesSnapshotRaw = raw;
  cachedSizes = sizes;

  return sizes;
};

const saveDashboardWidgets = (userId: string, widgets: DashboardWidgetId[]): void => {
  const table = readTable();
  const normalized = normalizeWidgetList(widgets);
  const current = table[userId] ?? {};
  const nextTable: UserSettingsTable = {
    ...table,
    [userId]: {
      ...current,
      dashboard: {
        ...current.dashboard,
        widgets: normalized,
      },
    },
  };

  writeTable(nextTable);
};

export const addDashboardWidget = (userId: string, widgetId: DashboardWidgetId): void => {
  const current = getDashboardWidgets(userId);
  if (current.includes(widgetId)) return;

  saveDashboardWidgets(userId, [...current, widgetId]);
};

export const removeDashboardWidget = (userId: string, widgetId: DashboardWidgetId): void => {
  const current = getDashboardWidgets(userId);
  if (!current.includes(widgetId)) return;

  saveDashboardWidgets(
    userId,
    current.filter((id) => id !== widgetId),
  );
};

export const moveDashboardWidget = (userId: string, fromIndex: number, toIndex: number): void => {
  const current = [...getDashboardWidgets(userId)];
  if (fromIndex < 0 || fromIndex >= current.length) return;

  const clampedTo = Math.max(0, Math.min(toIndex, current.length - 1));
  if (fromIndex === clampedTo) return;

  const [moved] = current.splice(fromIndex, 1);
  current.splice(clampedTo, 0, moved);
  saveDashboardWidgets(userId, current);
};

export const setDashboardWidgetSize = (
  userId: string,
  widgetId: DashboardWidgetId,
  size: DashboardWidgetSize,
): void => {
  const table = readTable();
  const current = table[userId] ?? {};
  const dashboard: DashboardWidgetSettings = current.dashboard ?? {
    widgets: [...DEFAULT_DASHBOARD_WIDGETS],
  };
  const widgets = normalizeStoredWidgets(dashboard.widgets) ?? [...DEFAULT_DASHBOARD_WIDGETS];
  const sizes = { ...normalizeWidgetSizes(dashboard.sizes), [widgetId]: size };
  const nextTable: UserSettingsTable = {
    ...table,
    [userId]: {
      ...current,
      dashboard: {
        ...dashboard,
        widgets,
        sizes,
      },
    },
  };

  writeTable(nextTable);
};

export const userSettingsService = {
  getDashboardWidgets,
  getDashboardWidgetSizes,
  addDashboardWidget,
  removeDashboardWidget,
  moveDashboardWidget,
  setDashboardWidgetSize,
  isDashboardWidgetId,
};

export const subscribeToUserSettings = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('user-settings-updated', callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('user-settings-updated', callback);
  };
};
