import { ReminderOffsetDays } from '../../lib/types';

export const LOW_STOCK_THRESHOLD = 10;

export const DEFAULT_REMINDER_TIME = '10:00';

export const DEFAULT_REMINDER_OFFSET_DAYS: ReminderOffsetDays = 1;

export const NOTIFICATION_POLL_INTERVAL_MS = 30_000;

export const MAX_READ_NOTIFICATION_IDS = 200;

export const REMINDER_OFFSET_OPTIONS: { days: ReminderOffsetDays; label: string }[] = [
  { days: 1, label: 'За 1 день' },
  { days: 3, label: 'За 3 дня' },
  { days: 7, label: 'За неделю' },
];

export const CALENDAR_GRID_CELLS = 42;

export const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
