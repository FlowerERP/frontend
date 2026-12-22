import { BOUQUET_TYPE_ID } from '../default-catalog';
import { OperationItem } from '../types';

export const formatMoney = (value: number): string => {
  return `${value.toLocaleString('ru-RU')} ₽`;
};

export const formatDate = (isoDate: string): string => {
  return new Date(isoDate).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatDateTime = (isoDate: string): string => {
  return new Date(isoDate).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatOperationComposition = (items?: OperationItem[]): string => {
  if (!items || items.length === 0) return '';

  return items
    .map((item) => {
      if (item.typeId === BOUQUET_TYPE_ID && item.details) {
        return `${item.name}: ${item.details}`;
      }

      return `${item.name} × ${item.quantity}`;
    })
    .join(', ');
};
