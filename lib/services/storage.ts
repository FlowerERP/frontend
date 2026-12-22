export const STORAGE_PREFIX = 'flower-shop:';

export const storageKey = (name: string): string => `${STORAGE_PREFIX}${name}`;

export const canUseStorage = (): boolean => {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
};

/**
 * Читает JSON из localStorage и возвращает fallback при отсутствии или повреждении данных.
 */
export const readJson = <T,>(key: string, fallback: T): T => {
  if (!canUseStorage()) return fallback;

  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;

    return JSON.parse(raw) as T;
  } catch (error) {
    console.error(`Не удалось прочитать данные из localStorage по ключу ${key}`, error);
    return fallback;
  }
};

export const writeJson = <T,>(key: string, value: T): void => {
  if (!canUseStorage()) return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Не удалось сохранить данные в localStorage по ключу ${key}`, error);
  }
};

export const removeStorage = (key: string): void => {
  if (!canUseStorage()) return;

  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.error(`Не удалось удалить ключ ${key} из localStorage`, error);
  }
};
