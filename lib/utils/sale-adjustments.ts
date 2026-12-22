import { SALE_DISCOUNT_PERCENTS } from '../../shared/constants/cart';
import { Flower, OperationItem, OperationRecord } from '../types';
import { applyDiscountPercent } from './discount';

export interface SaleTotals {
  amount: number;
  itemsCount: number;
}

export const calculateSaleTotals = (items: OperationItem[]): SaleTotals => {
  return items.reduce(
    (totals, item) => ({
      amount: totals.amount + item.price * item.quantity,
      itemsCount: totals.itemsCount + item.quantity,
    }),
    { amount: 0, itemsCount: 0 },
  );
};

// Старые записи истории не хранили процент скидки — восстанавливаем его по ценам каталога.
export const resolveSaleDiscountPercent = (
  record: Pick<OperationRecord, 'discountPercent' | 'items'>,
  flowers: Flower[],
): number => {
  if (typeof record.discountPercent === 'number') return record.discountPercent;

  const items = record.items ?? [];
  if (items.length === 0) return 0;

  const catalogPrices = new Map(flowers.map((flower) => [flower.id, flower.price]));
  const matchedPercents = items
    .filter((item) => catalogPrices.has(item.id))
    .map((item) => {
      const catalogPrice = catalogPrices.get(item.id) as number;
      return SALE_DISCOUNT_PERCENTS.filter(
        (percent) => applyDiscountPercent(catalogPrice, percent) === item.price,
      );
    })
    .filter((percents) => percents.length > 0);

  if (matchedPercents.length === 0) return 0;

  const commonPercents = matchedPercents.reduce((common, percents) => {
    return common.filter((percent) => percents.includes(percent));
  });

  return commonPercents.length === 1 ? commonPercents[0] : 0;
};

export const resolveSaleBasePrice = (
  item: OperationItem,
  discountPercent: number,
  flowers: Flower[],
): number => {
  if (typeof item.basePrice === 'number') return item.basePrice;
  if (discountPercent <= 0 || discountPercent >= 100) return item.price;

  const catalogFlower = flowers.find((flower) => flower.id === item.id);
  if (catalogFlower && applyDiscountPercent(catalogFlower.price, discountPercent) === item.price) {
    return catalogFlower.price;
  }

  return Math.round((item.price * 100) / (100 - discountPercent));
};

// Положительная дельта возвращает товар на склад, отрицательная — списывает.
export const calculateSaleInventoryDeltas = (
  previousItems: OperationItem[],
  nextItems: OperationItem[],
  knownFlowerIds?: Set<string>,
): Record<string, number> => {
  const deltas: Record<string, number> = {};

  previousItems.forEach((item) => {
    if (knownFlowerIds && !knownFlowerIds.has(item.id)) return;
    deltas[item.id] = (deltas[item.id] ?? 0) + item.quantity;
  });

  nextItems.forEach((item) => {
    if (knownFlowerIds && !knownFlowerIds.has(item.id)) return;
    deltas[item.id] = (deltas[item.id] ?? 0) - item.quantity;
  });

  return deltas;
};
