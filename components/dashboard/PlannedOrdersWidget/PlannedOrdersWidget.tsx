'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { CalendarClock } from 'lucide-react';
import { Reminder } from '../../../lib/types';
import {
  formatReminderDateShort,
  getReminderItemsSummary,
  getReminderTitle,
} from '../../../lib/utils/reminders';
import { getUpcomingReminders } from '../../../lib/utils/dashboard-widgets';
import styles from './PlannedOrdersWidget.module.css';

interface PlannedOrdersWidgetProps {
  reminders: Reminder[];
}

export const PlannedOrdersWidget = ({ reminders }: PlannedOrdersWidgetProps) => {
  const upcoming = useMemo(() => getUpcomingReminders(reminders), [reminders]);

  return (
    <section className={styles.card}>
      <header className={styles.card__header}>
        <h2 className={styles.card__title}>
          <CalendarClock size={18} /> Запланированные заказы
        </h2>
        <Link href="/reminders" className={styles.card__link}>
          Календарь
        </Link>
      </header>

      {upcoming.length > 0 ? (
        <div className={styles.list}>
          {upcoming.map((reminder) => (
            <div key={reminder.id} className={styles.item}>
              <div className={styles['item__main']}>
                <span className={styles['item__title']}>{getReminderTitle(reminder)}</span>
                <span className={styles['item__details']}>
                  {getReminderItemsSummary(reminder.items)}
                </span>
              </div>
              <span className={styles['item__date']}>{formatReminderDateShort(reminder.date)}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.empty}>Нет запланированных заказов</p>
      )}
    </section>
  );
};
