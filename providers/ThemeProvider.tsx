'use client';

import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';

export type ThemeScheme = 'light' | 'dark';
export type ThemeStyle = 'flat' | 'liquid';

export interface ThemeState {
  scheme: ThemeScheme;
  style: ThemeStyle;
}

const STORAGE_KEY = 'theme';
const DEFAULT_THEME: ThemeState = { scheme: 'light', style: 'flat' };

const listeners = new Set<() => void>();
let cachedTheme: ThemeState | null = null;

const parseStoredTheme = (raw: string | null): ThemeState => {
  if (!raw) return DEFAULT_THEME;

  if (raw === 'dark') return { scheme: 'dark', style: 'flat' };
  if (raw === 'light') return DEFAULT_THEME;
  if (raw === 'liquid') return { scheme: 'light', style: 'liquid' };

  try {
    const parsed = JSON.parse(raw) as Partial<ThemeState> | null;
    const scheme: ThemeScheme = parsed?.scheme === 'dark' ? 'dark' : 'light';
    const style: ThemeStyle = parsed?.style === 'liquid' ? 'liquid' : 'flat';

    return { scheme, style };
  } catch {
    return DEFAULT_THEME;
  }
};

const readTheme = (): ThemeState => {
  if (cachedTheme) return cachedTheme;

  const stored = window.localStorage.getItem(STORAGE_KEY);
  cachedTheme = parseStoredTheme(stored);

  return cachedTheme;
};

const getServerTheme = (): ThemeState => DEFAULT_THEME;

const subscribeToTheme = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const setTheme = (next: ThemeState) => {
  cachedTheme = next;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  listeners.forEach((listener) => listener());
};

const setScheme = (scheme: ThemeScheme) => {
  setTheme({ ...readTheme(), scheme });
};

const setStyle = (style: ThemeStyle) => {
  setTheme({ ...readTheme(), style });
};

const toggleStyle = () => {
  const current = readTheme();
  setTheme({ ...current, style: current.style === 'liquid' ? 'flat' : 'liquid' });
};

const applyThemeToDocument = (theme: ThemeState) => {
  const root = document.documentElement;

  root.classList.toggle('dark', theme.scheme === 'dark');
  root.classList.toggle('liquid', theme.style === 'liquid');
  root.style.colorScheme = theme.scheme === 'dark' ? 'dark' : 'light';
};

interface ThemeContextValue {
  scheme: ThemeScheme;
  style: ThemeStyle;
  setScheme: (scheme: ThemeScheme) => void;
  setStyle: (style: ThemeStyle) => void;
  toggleStyle: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  scheme: 'light',
  style: 'flat',
  setScheme: () => {},
  setStyle: () => {},
  toggleStyle: () => {},
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = useSyncExternalStore(subscribeToTheme, readTheme, getServerTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider
      value={{
        scheme: theme.scheme,
        style: theme.style,
        setScheme,
        setStyle,
        toggleStyle,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
