'use client';

import { useState, useSyncExternalStore } from 'react';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { remindersService, subscribeToReminders } from '../../lib/services/reminders';
import { ReminderCalendar } from '../../components/reminders/ReminderCalendar/ReminderCalendar';
import {
  ReminderFormModal,
  ReminderFormValues,
} from '../../components/reminders/ReminderFormModal/ReminderFormModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog/ConfirmDialog';
import { useToast } from '../../providers/ToastProvider';
import { Flower, Reminder } from '../../lib/types';
import { formatReminderDate, getReminderTitle } from '../../lib/utils/reminders';
import { toISODate } from '../../lib/utils/schedule';
import styles from './page.module.css';

const EMPTY_REMINDERS: Reminder[] = [];
const EMPTY_FLOWERS: Flower[] = [];

const getMonthStart = (date: Date): Date => {
  return new Date(date.getFullYear(), date.getMonth(), 1);
};

interface ReminderFormState {
  date: string;
  reminder: Reminder | null;
}

export default function RemindersPage() {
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
  const { showToast } = useToast();

  const [currentMonth, setCurrentMonth] = useState(() => getMonthStart(new Date()));
  const [formState, setFormState] = useState<ReminderFormState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Reminder | null>(null);

  const todayKey = toISODate(new Date());
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const handlePrevMonth = () => {
    setCurrentMonth((previous) => {
      return new Date(previous.getFullYear(), previous.getMonth() - 1, 1);
    });
  };

  const handleNextMonth = () => {
    setCurrentMonth((previous) => {
      return new Date(previous.getFullYear(), previous.getMonth() + 1, 1);
    });
  };

  const handleToday = () => {
    setCurrentMonth(getMonthStart(new Date()));
  };

  const handleAddForDate = (dateKey: string) => {
    if (dateKey < todayKey) return;

    setFormState({ date: dateKey, reminder: null });
  };

  const handleEditReminder = (reminder: Reminder) => {
    setFormState({ date: reminder.date, reminder });
  };

  const handleSave = (values: ReminderFormValues) => {
    const editingReminder = formState?.reminder;

    if (editingReminder) {
      remindersService.updateReminder(editingReminder.id, values);
      showToast('Напоминание обновлено', 'success');
    } else {
      remindersService.addReminder(values);
      showToast('Отложенный заказ добавлен', 'success');
    }

    setFormState(null);
  };

  const handleRequestDelete = (reminder: Reminder) => {
    setFormState(null);
    setPendingDelete(reminder);
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;

    remindersService.deleteReminder(pendingDelete.id);
    setPendingDelete(null);
    showToast('Напоминание удалено', 'success');
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Напоминания</h1>
          <p className={styles.subtitle}>
            Отложенные заказы на конкретные даты. Нажмите «+» у даты, чтобы добавить заказ.
          </p>
        </div>
      </div>

      <ReminderCalendar
        year={year}
        month={month}
        reminders={reminders}
        todayKey={todayKey}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        onToday={handleToday}
        onAddForDate={handleAddForDate}
        onEditReminder={handleEditReminder}
      />

      {formState && (
        <ReminderFormModal
          reminder={formState.reminder}
          initialDate={formState.date}
          flowers={flowers}
          onClose={() => setFormState(null)}
          onSave={handleSave}
          onDelete={handleRequestDelete}
        />
      )}

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        title="Удалить напоминание?"
        description={
          pendingDelete
            ? `Отложенный заказ «${getReminderTitle(pendingDelete)}» на ${formatReminderDate(pendingDelete.date)} будет удалён.`
            : undefined
        }
        confirmLabel="Удалить"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
