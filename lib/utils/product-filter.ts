import { Flower } from '../types';
import { FAVORITES_TYPE_ID } from '../services/types';

export const ALL_TYPE_FILTER_ID = 'all';

export const matchesTypeFilter = (
  flower: Flower,
  activeTypeId: string,
  favoriteIds: string[],
): boolean => {
  if (activeTypeId === ALL_TYPE_FILTER_ID) return true;
  if (activeTypeId === FAVORITES_TYPE_ID) return favoriteIds.includes(flower.id);

  return flower.typeId === activeTypeId;
};
