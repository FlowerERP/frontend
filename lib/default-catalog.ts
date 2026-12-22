import { ProductType } from './types';

export const FAVORITES_TYPE_ID = 't-favorites';
export const FLOWERS_TYPE_ID = 't-flowers';
export const BOUQUET_TYPE_ID = 't-bouquet';
export const PACKAGING_TYPE_ID = 't-packaging';
export const ACCESSORIES_TYPE_ID = 't-accessories';

export const DEFAULT_PRODUCT_TYPES: ProductType[] = [
  { id: FAVORITES_TYPE_ID, name: 'Избранное', system: true },
  { id: FLOWERS_TYPE_ID, name: 'Цветы', system: true },
  { id: BOUQUET_TYPE_ID, name: 'Букет', system: true },
  { id: PACKAGING_TYPE_ID, name: 'Упаковка', system: true },
  { id: ACCESSORIES_TYPE_ID, name: 'Аксессуары', system: true },
];

const DEFAULT_TYPE_IDS = new Set(DEFAULT_PRODUCT_TYPES.map((type) => type.id));

export const isSystemTypeId = (id: string): boolean => DEFAULT_TYPE_IDS.has(id);

export const isFavoritesTypeId = (id: string): boolean => id === FAVORITES_TYPE_ID;
