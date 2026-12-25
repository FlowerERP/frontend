'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Printer } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/Input/Input';
import { Select } from '../ui/Select/Select';
import { getUsersSnapshot, subscribeToUsers } from '../../lib/services/auth';
import {
  addShift,
  deleteShift,
  getShiftsSnapshot,
  subscribeToShifts,
} from '../../lib/services/shifts';
import { User, WorkShift } from '../../lib/types';
import {
  addDays,
  formatDayLabel,
  formatWeekRange,
  getEmployeeName,
  getWeekDates,
  getWeekStart,
  parseISODate,
  toISODate,
} from '../../lib/utils/schedule';
import { useUser } from '../../providers/UserProvider';
import { useToast } from '../../providers/ToastProvider';
import { WeekDatePicker } from './WeekDatePicker';
import { WeekScheduleBoard } from './WeekScheduleBoard';
import styles from './ScheduleTab.module.css';

const EMPTY_USERS: User[] = [];
const EMPTY_SHIFTS: WorkShift[] = [];
const DEFAULT_START_TIME = '09:00';
const DEFAULT_END_TIME = '18:00';

export const ScheduleTab = () => {
  const { user, stores, activeStoreId } = useUser();
  const { showToast } = useToast();
  const users = useSyncExternalStore(subscribeToUsers, () => getUsersSnapshot(), () => EMPTY_USERS);
  const shifts = useSyncExternalStore(subscribeToShifts, () => getShiftsSnapshot(), () => EMPTY_SHIFTS);

  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [weekStartIso, setWeekStartIso] = useState(() => toISODate(getWeekStart(new Date())));
  const [employeeId, setEmployeeId] = useState('');
  const [startTime, setStartTime] = useState(DEFAULT_START_TIME);
  const [endTime, setEndTime] = useState(DEFAULT_END_TIME);
  const [error, setError] = useState<string | null>(null);

  const ownerId = user?.id ?? '';
  const resolvedStoreId = useMemo(() => {
    if (selectedStoreId && stores.some((store) => store.id === selectedStoreId)) {
      return selectedStoreId;
    }
    if (activeStoreId && stores.some((store) => store.id === activeStoreId)) {
      return activeStoreId;
    }

    return stores[0]?.id ?? '';
  }, [selectedStoreId, stores, activeStoreId]);
  const currentStore = stores.find((store) => store.id === resolvedStoreId) ?? null;

  const employees = useMemo(
    () => users.filter((item) => item.role === 'florist' && item.ownerId === ownerId),
    [users, ownerId],
  );
  const usersMap = useMemo(() => new Map(users.map((item) => [item.id, item])), [users]);

  const storeEmployees = useMemo(
    () =>
      employees.filter((item) => (item.storeIds ?? []).includes(resolvedStoreId)),
    [employees, resolvedStoreId],
  );
  const resolvedEmployeeId = storeEmployees.some((item) => item.id === employeeId)
    ? employeeId
    : '';

  const weekDates = useMemo(() => getWeekDates(weekStartIso), [weekStartIso]);
  const weekEndIso = weekDates[weekDates.length - 1];

  const weekShifts = useMemo(() => {
    return shifts
      .filter(
        (shift) =>
          shift.storeId === resolvedStoreId &&
          shift.date >= weekStartIso &&
          shift.date <= weekEndIso,
      )
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime),
      );
  }, [shifts, resolvedStoreId, weekStartIso, weekEndIso]);

  const shiftsByDate = useMemo(() => {
    const grouped = new Map<string, WorkShift[]>();
    weekDates.forEach((day) => grouped.set(day, []));
    weekShifts.forEach((shift) => {
      const list = grouped.get(shift.date);
      if (list) list.push(shift);
      else grouped.set(shift.date, [shift]);
    });

    return grouped;
  }, [weekShifts, weekDates]);

  const employeeShiftsByDate = useMemo(() => {
    const grouped = new Map<string, WorkShift[]>();
    if (!resolvedEmployeeId) return grouped;

    weekShifts
      .filter((shift) => shift.employeeId === resolvedEmployeeId)
      .forEach((shift) => {
        const list = grouped.get(shift.date);
        if (list) list.push(shift);
        else grouped.set(shift.date, [shift]);
      });

    return grouped;
  }, [weekShifts, resolvedEmployeeId]);

  const selectedShiftTimes = useMemo(() => {
    const times = new Map<string, string>();
    employeeShiftsByDate.forEach((dayShifts, day) => {
      const firstShift = dayShifts[0];
      if (firstShift) times.set(day, `${firstShift.startTime} — ${firstShift.endTime}`);
    });

    return times;
  }, [employeeShiftsByDate]);

  const changeWeek = (offsetWeeks: number) => {
    const nextWeekStart = addDays(parseISODate(weekStartIso), offsetWeeks * 7);
    setWeekStartIso(toISODate(nextWeekStart));
    setError(null);
  };

  const handleToggleDate = (date: string) => {
    if (!user) return;
    setError(null);

    if (!resolvedStoreId) {
      setError('Выберите магазин');
      return;
    }
    if (!resolvedEmployeeId) {
      setError('Выберите сотрудника');
      return;
    }

    const existingShifts = employeeShiftsByDate.get(date) ?? [];
    if (existingShifts.length > 0) {
      existingShifts.forEach((shift) => deleteShift(shift.id));
      showToast('Рабочий день убран', 'info');
      return;
    }

    if (!startTime || !endTime) {
      setError('Заполните время смены');
      return;
    }
    if (endTime <= startTime) {
      setError('Время окончания должно быть позже времени начала');
      return;
    }

    try {
      addShift({
        ownerId: user.id,
        storeId: resolvedStoreId,
        employeeId: resolvedEmployeeId,
        date,
        startTime,
        endTime,
      });
      showToast('Рабочий день добавлен', 'success');
    } catch (toggleError) {
      const message =
        toggleError instanceof Error ? toggleError.message : 'Не удалось сохранить смену';
      setError(message);
      showToast(message, 'error');
    }
  };

  if (!user) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className={styles.screenOnly}>
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border bg-card p-4 sm:p-5">
            <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Select
                label="Магазин"
                id="schedule-store"
                value={resolvedStoreId}
                options={stores.map((store) => ({ value: store.id, label: store.name }))}
                placeholder={stores.length === 0 ? 'Нет магазинов' : undefined}
                onChange={(nextStoreId) => {
                  setSelectedStoreId(nextStoreId);
                  setError(null);
                }}
              />
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Неделя</span>
                <div className="flex h-9 items-center justify-between gap-2 rounded-md border px-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    aria-label="Предыдущая неделя"
                    onClick={() => changeWeek(-1)}
                  >
                    <ChevronLeft />
                  </Button>
                  <span className="truncate text-xs font-medium">
                    {formatWeekRange(weekStartIso)}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    aria-label="Следующая неделя"
                    onClick={() => changeWeek(1)}
                  >
                    <ChevronRight />
                  </Button>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Печать</span>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9"
                  onClick={() => window.print()}
                >
                  <Printer /> Печать расписания
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-lg border bg-card p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <CalendarDays className="size-5" />
              Рабочие дни сотрудника
            </h2>

            <div className="grid gap-4 md:grid-cols-3">
              <Select
                label="Сотрудник"
                id="schedule-employee"
                value={resolvedEmployeeId}
                options={storeEmployees.map((employee) => ({
                  value: employee.id,
                  label: `${employee.firstName} ${employee.lastName}`.trim(),
                }))}
                placeholder={
                  storeEmployees.length === 0
                    ? 'Нет сотрудников в магазине'
                    : 'Выберите сотрудника'
                }
                onChange={(nextEmployeeId) => {
                  setEmployeeId(nextEmployeeId);
                  setError(null);
                }}
              />
              <Input
                label="Начало смены"
                id="schedule-start"
                type="time"
                value={startTime}
                onChange={(event) => {
                  setStartTime(event.target.value);
                  setError(null);
                }}
              />
              <Input
                label="Окончание смены"
                id="schedule-end"
                type="time"
                value={endTime}
                onChange={(event) => {
                  setEndTime(event.target.value);
                  setError(null);
                }}
              />
            </div>

            {storeEmployees.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Сначала назначьте сотрудников на этот магазин во вкладке «Сотрудники».
              </p>
            )}

            {storeEmployees.length > 0 && !resolvedEmployeeId && (
              <p className="text-xs text-muted-foreground">
                Выберите сотрудника, чтобы отметить его рабочие дни на неделе.
              </p>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}

            <WeekDatePicker
              weekDates={weekDates}
              selectedShiftTimes={selectedShiftTimes}
              isDisabled={!resolvedStoreId || !resolvedEmployeeId}
              onToggleDate={handleToggleDate}
            />

            <p className="text-xs text-muted-foreground">
              Нажмите на дату, чтобы добавить или убрать рабочий день. Изменения сохраняются
              сразу, время смены применяется к новым рабочим дням.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h2 className="text-base font-semibold">Расписание на неделю</h2>
            {!currentStore ? (
              <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                Выберите магазин, чтобы посмотреть расписание.
              </p>
            ) : (
              <WeekScheduleBoard
                weekDates={weekDates}
                shiftsByDate={shiftsByDate}
                usersMap={usersMap}
              />
            )}
          </div>
        </div>
      </div>

      <div className={styles.printOnly}>
        <h1 className={styles.printTitle}>Расписание · {currentStore?.name ?? ''}</h1>
        <p className={styles.printPeriod}>{formatWeekRange(weekStartIso)}</p>
        <table className={styles.printTable}>
          <thead>
            <tr>
              <th>Дата</th>
              <th>Сотрудник</th>
              <th>Начало</th>
              <th>Окончание</th>
            </tr>
          </thead>
          <tbody>
            {weekDates.map((day) => {
              const dayShifts = shiftsByDate.get(day) ?? [];
              if (dayShifts.length === 0) {
                return (
                  <tr key={day}>
                    <td>{formatDayLabel(day)}</td>
                    <td colSpan={3}>Нет смен</td>
                  </tr>
                );
              }

              return dayShifts.map((shift, index) => (
                <tr key={shift.id}>
                  <td>{index === 0 ? formatDayLabel(day) : ''}</td>
                  <td>{getEmployeeName(usersMap, shift.employeeId)}</td>
                  <td>{shift.startTime}</td>
                  <td>{shift.endTime}</td>
                </tr>
              ));
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
