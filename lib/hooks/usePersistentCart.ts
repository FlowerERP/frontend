'use client';

import { useState, useEffect } from 'react';
import { Flower } from '../types';
import { useIsHydrated } from './useIsHydrated';

export interface CartItem {
  flower: Flower;
  quantity: number;
  customPrice: number;
}

interface StoredCartItem {
  flowerId: string;
  quantity: number;
  customPrice: number;
}

const parseStoredCart = (raw: string): StoredCartItem[] => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is StoredCartItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as StoredCartItem).flowerId === 'string' &&
        typeof (item as StoredCartItem).quantity === 'number' &&
        typeof (item as StoredCartItem).customPrice === 'number',
    );
  } catch (error) {
    console.error('Failed to parse cart from storage', error);
    return [];
  }
};

const restoreCart = (storageKey: string, allFlowers: Flower[]): CartItem[] => {
  const saved = window.localStorage.getItem(storageKey);
  if (!saved) return [];

  return parseStoredCart(saved)
    .map((item) => {
      const flower = allFlowers.find((candidate) => candidate.id === item.flowerId);
      if (!flower) return null;

      return { flower, quantity: item.quantity, customPrice: item.customPrice };
    })
    .filter((item): item is CartItem => item !== null);
};

export const usePersistentCart = (storageKey: string, allFlowers: Flower[]) => {
  const isHydrated = useIsHydrated();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  if (isHydrated && loadedKey !== storageKey) {
    const restored = restoreCart(storageKey, allFlowers);
    setLoadedKey(storageKey);
    setCart(restored);
  }

  useEffect(() => {
    if (!isHydrated || loadedKey !== storageKey) return;

    const toSave = cart.map((item) => ({
      flowerId: item.flower.id,
      quantity: item.quantity,
      customPrice: item.customPrice,
    }));
    window.localStorage.setItem(storageKey, JSON.stringify(toSave));
  }, [cart, storageKey, isHydrated, loadedKey]);

  return { cart, setCart, isHydrated };
};
