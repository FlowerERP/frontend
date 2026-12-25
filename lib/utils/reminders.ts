import { Reminder, ReminderItem, ReminderOffsetDays } from '../types';
import { addDays, getWeekStart, parseISODate, toISODate } from './schedule';
import {
  CALENDAR_GRID_CELLS,
  REMINDER_OFFSET_OPTIONS,
} from '../../shared/constants/notifications';

const OFFSET_LABELS: Record<ReminderOffsetDays, string> = {
  1: 'за 1 день',
  3: 'за 3 дня',
  7: 'за неделю',
};

export const getReminderTitle = (reminder: Pick<Reminder, 'title'>): string => {
  const title = reminder.title.trim();

  return title || 'Отложенный заказ';
};

export const getReminderTriggerDate = (
  reminder: Pick<Reminder, 'date' | 'offsetDays' | 'time'>,
): Date => {
  const trigger = parseISODate(reminder.date);
  trigger.setDate(trigger.getDate() - reminder.offsetDays);

  const [hours, minutes] = reminder.time.split(':').map(Number);
  trigger.setHours(hours || 0, minutes || 0, 0, 0);

  return trigger;
};

export const formatReminderDate = (dateKey: string): string => {
  return parseISODate(dateKey).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export const formatReminderDateShort = (dateKey: string): string => {
  return parseISODate(dateKey).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });
};

export const formatReminderOffset = (offsetDays: ReminderOffsetDays): string => {
  return OFFSET_LABELS[offsetDays] ?? OFFSET_LABELS[1];
};

export const formatReminderSchedule = (
  reminder: Pick<Reminder, 'date' | 'offsetDays' | 'time'>,
): string => {
  return `Напомнить ${formatReminderOffset(reminder.offsetDays)} в ${reminder.time}`;
};

export const getReminderItemsSummary = (items: ReminderItem[], limit = 2): string => {
  if (items.length === 0) return 'состав не указан';

  const parts = items
    .slice(0, limit)
    .map((item) => `${item.name} × ${item.quantity}`);

  if (items.length > limit) {
    parts.push(`и ещё ${items.length - limit}`);
  }

  return parts.join(', ');
};

export const getReminderItemsCount = (items: ReminderItem[]): number => {
  return items.reduce((sum, item) => sum + item.quantity, 0);
};

export const getReminderOffsetLabel = (offsetDays: ReminderOffsetDays): string => {
  return REMINDER_OFFSET_OPTIONS.find((option) => option.days === offsetDays)?.label ?? '';
};

export const getMonthGridDates = (year: number, month: number): string[] => {
  const monthStart = new Date(year, month, 1);
  const gridStart = getWeekStart(monthStart);

  return Array.from({ length: CALENDAR_GRID_CELLS }, (_, index) => {
    return toISODate(addDays(gridStart, index));
  });
};

export const formatMonthTitle = (year: number, month: number): string => {
  const label = new Date(year, month, 1).toLocaleDateString('ru-RU', {
    month: 'long',
    year: 'numeric',
  });

  return label.charAt(0).toUpperCase() + label.slice(1);
};
