import { Flower } from '../types';

export interface ProductSearchSuggestion {
  id: string;
  label: string;
  hint?: string;
}

export const normalizeSearchText = (value: string): string => {
  return value.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
};

export const tokenizeSearchQuery = (query: string): string[] => {
  const normalized = normalizeSearchText(query);

  return normalized ? normalized.split(' ') : [];
};

export const matchesProductSearch = (name: string, query: string): boolean => {
  const tokens = tokenizeSearchQuery(query);

  if (tokens.length === 0) return true;

  const normalizedName = normalizeSearchText(name);

  return tokens.every((token) => normalizedName.includes(token));
};

export const buildProductSuggestions = (
  flowers: Flower[],
  query: string,
  options: { limit?: number; getHint?: (flower: Flower) => string | undefined } = {},
): ProductSearchSuggestion[] => {
  const normalizedQuery = normalizeSearchText(query);

  if (!normalizedQuery) return [];

  const limit = options.limit ?? 8;
  const seenNames = new Set<string>();

  return flowers
    .filter((flower) => matchesProductSearch(flower.name, query))
    .sort((left, right) => {
      const leftStarts = normalizeSearchText(left.name).startsWith(normalizedQuery);
      const rightStarts = normalizeSearchText(right.name).startsWith(normalizedQuery);

      if (leftStarts !== rightStarts) return leftStarts ? -1 : 1;

      return left.name.localeCompare(right.name, 'ru');
    })
    .filter((flower) => {
      if (seenNames.has(flower.name)) return false;
      seenNames.add(flower.name);

      return true;
    })
    .slice(0, limit)
    .map((flower) => ({
      id: flower.id,
      label: flower.name,
      hint: options.getHint?.(flower),
    }));
};
