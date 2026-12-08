'use client';

import { Leaf, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../../providers/ThemeProvider';
import styles from './ThemeSwitcher.module.css';

// Заменили эмодзи на компоненты иконок
const THEMES = [
  { id: 'default', icon: Leaf, title: 'Основная (Зеленая)' },
  { id: 'light', icon: Sun, title: 'Светлая' },
  { id: 'dark', icon: Moon, title: 'Темная' },
] as const;

export const ThemeSwitcher = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className={styles.switcher}>
      {THEMES.map((t) => {
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            className={`${styles.switcher__btn} ${theme === t.id ? styles['switcher__btn--active'] : ''}`}
            onClick={() => setTheme(t.id)}
            title={t.title}
            tabIndex={-1}
          >
            <Icon size={18} />
          </button>
        );
      })}
    </div>
  );
};