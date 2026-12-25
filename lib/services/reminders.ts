import { Reminder } from '../types';
import { buildStoreStorageKey, getActiveStoreIdForCurrentUser, subscribeToStoreChange } from './store-scope';
import { canUseStorage, readJson, writeJson } from './storage';

const STORAGE_NAME = 'reminders';
const EMPTY_REMINDERS: Reminder[] = [];

let cachedStoreId: string | null = null;
let cachedReminders: Reminder[] | null = null;

const persistReminders = (storeId: string, reminders: Reminder[]): void => {
  writeJson(buildStoreStorageKey(STORAGE_NAME, storeId), reminders);
  cachedStoreId = storeId;
  cachedReminders = reminders;
};

const normalizeReminders = (value: unknown): Reminder[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((item): item is Reminder => {
    if (!item || typeof item !== 'object') return false;

    const reminder = item as Partial<Reminder>;

    return typeof reminder.id === 'string' && typeof reminder.date === 'string';
  });
};

export type ReminderInput = Omit<Reminder, 'id' | 'createdAt'>;

export const remindersService = {
  getReminders: (): Reminder[] => {
    if (!canUseStorage()) return EMPTY_REMINDERS;

    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return EMPTY_REMINDERS;
    if (cachedReminders && cachedStoreId === storeId) return cachedReminders;

    const key = buildStoreStorageKey(STORAGE_NAME, storeId);
    const stored = window.localStorage.getItem(key);

    if (!stored) {
      cachedStoreId = storeId;
      cachedReminders = EMPTY_REMINDERS;

      return cachedReminders;
    }

    const parsed = readJson<unknown>(key, []);
    cachedStoreId = storeId;
    cachedReminders = normalizeReminders(parsed);

    return cachedReminders;
  },

  addReminder: (input: ReminderInput): Reminder => {
    const storeId = getActiveStoreIdForCurrentUser();
    const reminders = remindersService.getReminders();
    const newReminder: Reminder = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    if (storeId) {
      persistReminders(storeId, [...reminders, newReminder]);
      window.dispatchEvent(new Event('reminders-updated'));
    }

    return newReminder;
  },

  updateReminder: (id: string, updates: Partial<ReminderInput>): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return;

    const reminders = remindersService.getReminders();
    const updated = reminders.map((reminder) => {
      return reminder.id === id ? { ...reminder, ...updates } : reminder;
    });

    persistReminders(storeId, updated);
    window.dispatchEvent(new Event('reminders-updated'));
  },

  deleteReminder: (id: string): void => {
    const storeId = getActiveStoreIdForCurrentUser();
    if (!storeId) return;

    const reminders = remindersService.getReminders();
    persistReminders(storeId, reminders.filter((reminder) => reminder.id !== id));
    window.dispatchEvent(new Event('reminders-updated'));
  },
};

export const subscribeToReminders = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('reminders-updated', callback);
  const unsubscribeStore = subscribeToStoreChange(callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('reminders-updated', callback);
    unsubscribeStore();
  };
};
