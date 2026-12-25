import { AppNotification, Flower, Reminder } from '../types';
import { LOW_STOCK_THRESHOLD } from '../../shared/constants/notifications';
import {
  formatReminderDate,
  formatReminderOffset,
  getReminderItemsSummary,
  getReminderTitle,
  getReminderTriggerDate,
} from './reminders';

export const buildReminderNotificationId = (
  reminder: Pick<Reminder, 'id' | 'date' | 'offsetDays' | 'time'>,
): string => {
  return `reminder:${reminder.id}:${reminder.date}:${reminder.offsetDays}:${reminder.time}`;
};

export const buildLowStockNotificationId = (flowerId: string, stock: number): string => {
  return `low-stock:${flowerId}:${stock}`;
};

interface BuildNotificationsParams {
  reminders: Reminder[];
  flowers: Flower[];
  inventory: Record<string, number>;
  now: Date;
  lowStockHref: string;
}

const buildReminderNotifications = (
  reminders: Reminder[],
  now: Date,
): AppNotification[] => {
  return reminders
    .map((reminder) => ({ reminder, trigger: getReminderTriggerDate(reminder) }))
    .filter(({ trigger }) => trigger.getTime() <= now.getTime())
    .sort((left, right) => right.trigger.getTime() - left.trigger.getTime())
    .map(({ reminder, trigger }) => ({
      id: buildReminderNotificationId(reminder),
      type: 'reminder' as const,
      title: `Напоминание: ${getReminderTitle(reminder)}`,
      message: [
        `Заказ на ${formatReminderDate(reminder.date)}`,
        getReminderItemsSummary(reminder.items),
        `${formatReminderOffset(reminder.offsetDays)} в ${reminder.time}`,
      ].join(' · '),
      href: '/reminders',
      createdAt: trigger.toISOString(),
    }));
};

const buildLowStockNotifications = (
  flowers: Flower[],
  inventory: Record<string, number>,
  now: Date,
  href: string,
): AppNotification[] => {
  return flowers
    .map((flower) => ({ flower, stock: inventory[flower.id] || 0 }))
    .filter(({ stock }) => stock > 0 && stock < LOW_STOCK_THRESHOLD)
    .sort((left, right) => {
      if (left.stock !== right.stock) return left.stock - right.stock;

      return left.flower.name.localeCompare(right.flower.name, 'ru');
    })
    .map(({ flower, stock }) => ({
      id: buildLowStockNotificationId(flower.id, stock),
      type: 'low-stock' as const,
      title: `Заканчивается: ${flower.name}`,
      message: `Осталось ${stock} шт. Пора докупить товар.`,
      href,
      createdAt: now.toISOString(),
    }));
};

export const buildAppNotifications = ({
  reminders,
  flowers,
  inventory,
  now,
  lowStockHref,
}: BuildNotificationsParams): AppNotification[] => {
  return [
    ...buildReminderNotifications(reminders, now),
    ...buildLowStockNotifications(flowers, inventory, now, lowStockHref),
  ];
};

export const isNotificationUnread = (
  notification: AppNotification,
  readIds: string[],
): boolean => {
  return !readIds.includes(notification.id);
};

export const getUnreadNotificationsCount = (
  notifications: AppNotification[],
  readIds: string[],
): number => {
  const readSet = new Set(readIds);

  return notifications.filter((notification) => !readSet.has(notification.id)).length;
};
