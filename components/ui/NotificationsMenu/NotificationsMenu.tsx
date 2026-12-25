'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { AlertTriangle, Bell, CalendarClock, CheckCheck } from 'lucide-react';
import { flowerService, subscribeToFlowers } from '../../../lib/services/flowers';
import { inventoryService, subscribeToInventory } from '../../../lib/services/inventory';
import { remindersService, subscribeToReminders } from '../../../lib/services/reminders';
import {
  notificationReadsService,
  subscribeToNotificationReads,
} from '../../../lib/services/notification-reads';
import {
  buildAppNotifications,
  getUnreadNotificationsCount,
} from '../../../lib/utils/notifications';
import { NOTIFICATION_POLL_INTERVAL_MS } from '../../../shared/constants/notifications';
import { useUser } from '../../../providers/UserProvider';
import { useToast } from '../../../providers/ToastProvider';
import { Button } from '../button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu';
import { cn } from '@/lib/utils';

const EMPTY_REMINDERS: ReturnType<typeof remindersService.getReminders> = [];
const EMPTY_FLOWERS: ReturnType<typeof flowerService.getFlowers> = [];
const EMPTY_INVENTORY: Record<string, number> = {};
const EMPTY_READ_IDS: string[] = [];

export const NotificationsMenu = () => {
  const { user } = useUser();
  const { showToast } = useToast();
  const [now, setNow] = useState(() => new Date());

  const reminders = useSyncExternalStore(
    subscribeToReminders,
    () => remindersService.getReminders(),
    () => EMPTY_REMINDERS,
  );
  const flowers = useSyncExternalStore(
    subscribeToFlowers,
    () => flowerService.getFlowers(),
    () => EMPTY_FLOWERS,
  );
  const inventory = useSyncExternalStore(
    subscribeToInventory,
    () => inventoryService.getInventory(),
    () => EMPTY_INVENTORY,
  );
  const readIds = useSyncExternalStore(
    subscribeToNotificationReads,
    () => notificationReadsService.getReadIds(),
    () => EMPTY_READ_IDS,
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, NOTIFICATION_POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, []);

  const lowStockHref = user?.role === 'owner' ? '/stock' : '/sales';

  const notifications = useMemo(() => {
    return buildAppNotifications({
      reminders,
      flowers,
      inventory,
      now,
      lowStockHref,
    });
  }, [reminders, flowers, inventory, now, lowStockHref]);

  const readIdSet = useMemo(() => new Set(readIds), [readIds]);
  const unreadCount = getUnreadNotificationsCount(notifications, readIds);
  const seenIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(notifications.map((notification) => notification.id));

      return;
    }

    notifications.forEach((notification) => {
      if (seenIdsRef.current?.has(notification.id)) return;

      seenIdsRef.current?.add(notification.id);

      if (notification.type !== 'reminder' || readIdSet.has(notification.id)) return;

      showToast(`${notification.title}. ${notification.message}`, 'info');
    });
  }, [notifications, readIdSet, showToast]);

  const handleMarkAllRead = () => {
    notificationReadsService.markAllRead(notifications.map((notification) => notification.id));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative shrink-0"
          tabIndex={-1}
          aria-label={unreadCount > 0 ? `Уведомления, новых: ${unreadCount}` : 'Уведомления'}
        >
          <Bell />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] leading-none font-semibold text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <span className="text-sm font-medium">Уведомления</span>
          {unreadCount > 0 && (
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
              tabIndex={-1}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="size-3.5" />
              Прочитать все
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto p-1">
          {notifications.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              Пока нет уведомлений
            </p>
          ) : (
            notifications.map((notification) => {
              const isUnread = !readIdSet.has(notification.id);
              const isReminder = notification.type === 'reminder';

              return (
                <DropdownMenuItem
                  key={notification.id}
                  asChild
                  className={cn(
                    'cursor-pointer items-start gap-2 py-2',
                    isUnread && 'bg-accent/40',
                  )}
                >
                  <Link
                    href={notification.href}
                    tabIndex={-1}
                    onClick={() => notificationReadsService.markRead(notification.id)}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full',
                        isReminder
                          ? 'bg-primary/10 text-primary'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
                      )}
                    >
                      {isReminder ? (
                        <CalendarClock className="size-3.5" />
                      ) : (
                        <AlertTriangle className="size-3.5" />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-sm leading-tight font-medium">
                        <span className="min-w-0 flex-1 break-words">{notification.title}</span>
                        {isUnread && (
                          <span className="size-2 shrink-0 rounded-full bg-primary" />
                        )}
                      </span>
                      <span className="text-xs break-words whitespace-normal text-muted-foreground">
                        {notification.message}
                      </span>
                    </span>
                  </Link>
                </DropdownMenuItem>
              );
            })
          )}
        </div>
        <DropdownMenuSeparator className="my-0" />
        <DropdownMenuItem asChild>
          <Link href="/reminders" tabIndex={-1} className="cursor-pointer">
            <CalendarClock />
            Календарь напоминаний
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
