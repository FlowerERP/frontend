import { ACCESSORIES_TYPE_ID, PACKAGING_TYPE_ID } from '../default-catalog';
import { Flower } from '../types';
import {
  SALE_QUICK_QUANTITIES,
  SALE_SMALL_ITEM_QUICK_QUANTITIES,
} from '../../shared/constants/cart';

const SMALL_ITEM_TYPE_IDS = new Set<string>([PACKAGING_TYPE_ID, ACCESSORIES_TYPE_ID]);

export const getSaleQuickQuantities = (flower: Pick<Flower, 'typeId'>): readonly number[] => {
  return SMALL_ITEM_TYPE_IDS.has(flower.typeId)
    ? SALE_SMALL_ITEM_QUICK_QUANTITIES
    : SALE_QUICK_QUANTITIES;
};
