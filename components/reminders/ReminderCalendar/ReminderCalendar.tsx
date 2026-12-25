'use client';

import { useMemo } from 'react';
import { Bell, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Reminder } from '../../../lib/types';
import {
  formatMonthTitle,
  formatReminderDate,
  formatReminderSchedule,
  getMonthGridDates,
  getReminderTitle,
} from '../../../lib/utils/reminders';
import { parseISODate } from '../../../lib/utils/schedule';
import { WEEKDAY_LABELS } from '../../../shared/constants/notifications';
import styles from './ReminderCalendar.module.css';

interface ReminderCalendarProps {
  year: number;
  month: number;
  reminders: Reminder[];
  todayKey: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onAddForDate: (dateKey: string) => void;
  onEditReminder: (reminder: Reminder) => void;
}

export const ReminderCalendar = ({
  year,
  month,
  reminders,
  todayKey,
  onPrevMonth,
  onNextMonth,
  onToday,
  onAddForDate,
  onEditReminder,
}: ReminderCalendarProps) => {
  const dates = useMemo(() => getMonthGridDates(year, month), [year, month]);
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

  const remindersByDate = useMemo(() => {
    const grouped = new Map<string, Reminder[]>();

    reminders.forEach((reminder) => {
      const list = grouped.get(reminder.date) ?? [];
      list.push(reminder);
      grouped.set(reminder.date, list);
    });

    return grouped;
  }, [reminders]);

  return (
    <section className={styles.calendar}>
      <div className={styles.toolbar}>
        <h2 className={styles['toolbar__title']}>{formatMonthTitle(year, month)}</h2>
        <div className={styles['toolbar__controls']}>
          <button
            type="button"
            className={styles['nav-btn']}
            onClick={onToday}
            title="Текущий месяц"
          >
            Сегодня
          </button>
          <button
            type="button"
            className={styles['nav-icon']}
            onClick={onPrevMonth}
            aria-label="Предыдущий месяц"
            title="Предыдущий месяц"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className={styles['nav-icon']}
            onClick={onNextMonth}
            aria-label="Следующий месяц"
            title="Следующий месяц"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className={styles['grid-scroll']}>
        <div className={styles.weekdays}>
          {WEEKDAY_LABELS.map((label) => (
            <div key={label} className={styles.weekday}>
              {label}
            </div>
          ))}
        </div>
        <div className={styles.grid}>
          {dates.map((dateKey) => {
            const isCurrentMonth = dateKey.startsWith(monthPrefix);
            const isToday = dateKey === todayKey;
            const isPast = dateKey < todayKey;
            const dayReminders = remindersByDate.get(dateKey) ?? [];

            const cellClassName = [
              styles.cell,
              isCurrentMonth ? '' : styles['cell--outside'],
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div key={dateKey} className={cellClassName}>
                <div className={styles['cell__header']}>
                  <span
                    className={`${styles['cell__day']} ${
                      isToday ? styles['cell__day--today'] : ''
                    }`}
                  >
                    {parseISODate(dateKey).getDate()}
                  </span>
                  <button
                    type="button"
                    className={styles['cell__add']}
                    disabled={isPast}
                    aria-label={`Добавить отложенный заказ на ${formatReminderDate(dateKey)}`}
                    title={
                      isPast
                        ? 'Нельзя добавить заказ на прошедшую дату'
                        : 'Добавить отложенный заказ'
                    }
                    onClick={() => onAddForDate(dateKey)}
                  >
                    <Plus size={13} />
                  </button>
                </div>
                {dayReminders.length > 0 && (
                  <div className={styles['cell__events']}>
                    {dayReminders.map((reminder) => (
                      <button
                        key={reminder.id}
                        type="button"
                        className={styles.event}
                        title={`${getReminderTitle(reminder)} — ${formatReminderSchedule(reminder)}`}
                        onClick={() => onEditReminder(reminder)}
                      >
                        <Bell size={11} className={styles['event__icon']} />
                        <span className={styles['event__title']}>
                          {getReminderTitle(reminder)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
