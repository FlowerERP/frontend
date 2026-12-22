'use client';

import { useEffect, useState } from 'react';
import { useIsHydrated } from './useIsHydrated';

export type ProductViewMode = 'cards' | 'list';

const isViewMode = (value: string | null): value is ProductViewMode => {
  return value === 'cards' || value === 'list';
};

export const usePersistentViewMode = (
  storageKey: string,
  defaultMode: ProductViewMode = 'cards',
) => {
  const isHydrated = useIsHydrated();
  const [mode, setMode] = useState<ProductViewMode>(defaultMode);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  if (isHydrated && loadedKey !== storageKey) {
    const stored = window.localStorage.getItem(storageKey);

    setLoadedKey(storageKey);
    setMode(isViewMode(stored) ? stored : defaultMode);
  }

  useEffect(() => {
    if (!isHydrated || loadedKey !== storageKey) return;

    window.localStorage.setItem(storageKey, mode);
  }, [mode, storageKey, isHydrated, loadedKey]);

  return [mode, setMode] as const;
};
