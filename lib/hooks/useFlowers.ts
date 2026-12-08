'use client';

import { useSyncExternalStore } from 'react';
import { Flower } from '../types';
import { flowerService } from '../services/flowers';

// Функция подписки. Так как localStorage не имеет события 'change', 
// мы будем использовать кастомное событие для обновления между вкладками
// или просто возвращать функцию отписки (для простоты).
const subscribe = (callback: () => void) => {
  window.addEventListener('storage', callback);
  // Кастомное событие для обновления в той же вкладке
  window.addEventListener('flower-updated', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('flower-updated', callback);
  };
};

// Функция получения данных на клиенте
const getSnapshot = () => {
  return JSON.stringify(flowerService.getFlowers());
};

// Функция получения данных на сервере (SSR)
const getServerSnapshot = () => {
  return JSON.stringify([]); // На сервере возвращаем пустой массив, чтобы не было Hydration Mismatch
};

export const useFlowers = (): Flower[] => {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return JSON.parse(snapshot);
};

// Вспомогательная функция для триггера обновления в той же вкладке
export const triggerFlowersUpdate = () => {
  window.dispatchEvent(new Event('flower-updated'));
};