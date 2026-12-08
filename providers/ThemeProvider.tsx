'use client';

import { createContext, useContext, useEffect, useState } from 'react';

// Добавили 'default' (зеленая) и убрали 'floral', если она больше не нужна
type Theme = 'default' | 'light' | 'dark';

const ThemeContext = createContext({
  theme: 'default' as Theme,
  setTheme: (theme: Theme) => {},
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setTheme] = useState<Theme>('default');

  useEffect(() => {
    // Если тема 'default', мы можем убрать атрибут, чтобы сработал :root
    if (theme === 'default') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);