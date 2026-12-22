import { User } from '../types';

const DAYS_IN_WEEK = 7;

export const toISODate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

export const parseISODate = (isoDate: string): Date => {
  const [year, month, day] = isoDate.split('-').map(Number);

  return new Date(year, (month || 1) - 1, day || 1);
};

export const getWeekStart = (date: Date): Date => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const day = start.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diff);

  return start;
};

export const addDays = (date: Date, days: number): Date => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);

  return next;
};

export const getWeekDates = (weekStartIso: string): string[] => {
  const start = parseISODate(weekStartIso);

  return Array.from({ length: DAYS_IN_WEEK }, (_, index) => {
    return toISODate(addDays(start, index));
  });
};

export const formatWeekRange = (weekStartIso: string): string => {
  const start = parseISODate(weekStartIso);
  const end = addDays(start, DAYS_IN_WEEK - 1);

  return `${start.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} — ${end.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}`;
};

export const formatDayLabel = (isoDate: string): string => {
  return parseISODate(isoDate).toLocaleDateString('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
};

export const formatWeekdayShort = (isoDate: string): string => {
  return parseISODate(isoDate).toLocaleDateString('ru-RU', { weekday: 'short' });
};

export const formatDayNumber = (isoDate: string): string => {
  return parseISODate(isoDate).toLocaleDateString('ru-RU', { day: 'numeric' });
};

export const formatMonthShort = (isoDate: string): string => {
  return parseISODate(isoDate).toLocaleDateString('ru-RU', { month: 'short' });
};

export const getEmployeeName = (
  usersMap: Map<string, User>,
  employeeId: string,
): string => {
  const employee = usersMap.get(employeeId);
  if (!employee) return 'Неизвестный сотрудник';

  return `${employee.firstName} ${employee.lastName}`.trim();
};
