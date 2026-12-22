import { Flower, OperationItem } from '../types';

const DATE_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const ARCHIVE_NOON_HOUR = 12;

export const getArchiveDateValue = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

// Архивная дата хранится локальным полднем, чтобы в любом часовом поясе
// оставаться тем же календарным днём.
export const parseArchiveDate = (value: string, now: Date = new Date()): Date | null => {
  const match = DATE_INPUT_PATTERN.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, ARCHIVE_NOON_HOUR, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999,
  );

  if (date.getTime() > endOfToday.getTime()) return null;
  if (date.getTime() > now.getTime()) return new Date(now);

  return date;
};

export const createArchiveSaleItem = (
  flower: Flower,
  quantity: number,
  price: number,
): OperationItem => {
  const item: OperationItem = {
    id: flower.id,
    name: flower.name,
    quantity,
    price,
    basePrice: price,
    typeId: flower.typeId,
  };

  if (flower.purchasePrice > 0) {
    item.purchasePrice = flower.purchasePrice;
  }

  if (flower.description) {
    item.details = flower.description;
  }

  return item;
};

export const parseArchiveAmount = (value: string | number): number => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Number.NaN;
  }

  const normalized = value.trim().replace(',', '.');
  if (!normalized) return Number.NaN;

  const amount = Number(normalized);

  return Number.isFinite(amount) ? amount : Number.NaN;
};

export const calculateArchiveItemsTotal = (items: OperationItem[]): number => {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
};

export const normalizeArchiveSaleItems = (items: OperationItem[]): OperationItem[] => {
  return items.map((item) => {
    const normalized: OperationItem = {
      id: item.id,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      basePrice: item.price,
    };

    if (item.typeId) normalized.typeId = item.typeId;
    if (item.details) normalized.details = item.details;
    if (item.purchasePrice && item.purchasePrice > 0) {
      normalized.purchasePrice = item.purchasePrice;
    }

    return normalized;
  });
};
