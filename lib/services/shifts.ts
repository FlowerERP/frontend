import { WorkShift } from '../types';
import { canUseStorage, readJson, storageKey, writeJson } from './storage';

const SHIFTS_KEY = storageKey('shifts');

let cachedShifts: WorkShift[] | null = null;

const readShifts = (): WorkShift[] => {
  if (cachedShifts) return cachedShifts;

  const parsed = readJson<WorkShift[]>(SHIFTS_KEY, []);
  cachedShifts = Array.isArray(parsed) ? parsed : [];

  return cachedShifts;
};

const writeShifts = (shifts: WorkShift[]): void => {
  cachedShifts = shifts;
  writeJson(SHIFTS_KEY, shifts);

  if (canUseStorage()) {
    window.dispatchEvent(new Event('shifts-updated'));
  }
};

const validateShift = (shift: Pick<WorkShift, 'date' | 'startTime' | 'endTime'>): void => {
  if (!shift.date) {
    throw new Error('Укажите дату смены');
  }

  if (!shift.startTime || !shift.endTime) {
    throw new Error('Укажите время начала и окончания');
  }

  if (shift.endTime <= shift.startTime) {
    throw new Error('Время окончания должно быть позже времени начала');
  }
};

export const getShiftsSnapshot = (): WorkShift[] => readShifts();

export const addShift = (input: Omit<WorkShift, 'id'>): WorkShift => {
  validateShift(input);

  const shift: WorkShift = {
    ...input,
    id: crypto.randomUUID(),
  };

  writeShifts([...readShifts(), shift]);

  return shift;
};

export const updateShift = (
  id: string,
  updates: Partial<Omit<WorkShift, 'id'>>,
): WorkShift => {
  const shifts = readShifts();
  const current = shifts.find((shift) => shift.id === id);
  if (!current) {
    throw new Error('Смена не найдена');
  }

  const updated: WorkShift = { ...current, ...updates };
  validateShift(updated);
  writeShifts(shifts.map((shift) => (shift.id === id ? updated : shift)));

  return updated;
};

export const deleteShift = (id: string): void => {
  writeShifts(readShifts().filter((shift) => shift.id !== id));
};

export const subscribeToShifts = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('shifts-updated', callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('shifts-updated', callback);
  };
};
