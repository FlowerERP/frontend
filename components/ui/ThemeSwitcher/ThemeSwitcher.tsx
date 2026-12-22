'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../../providers/ThemeProvider';
import { Button } from '../button';

const THEMES = [
  { id: 'light', icon: Sun, title: 'Светлая' },
  { id: 'dark', icon: Moon, title: 'Тёмная' },
] as const;

export const ThemeSwitcher = () => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="inline-flex shrink-0 items-center rounded-lg bg-muted p-0.5">
      {THEMES.map((item) => {
        const Icon = item.icon;
        const isActive = theme === item.id;

        return (
          <Button
            key={item.id}
            type="button"
            variant="ghost"
            size="icon"
            title={item.title}
            aria-label={item.title}
            aria-pressed={isActive}
            tabIndex={-1}
            className={isActive ? 'bg-background text-foreground shadow-sm hover:bg-background' : 'text-muted-foreground'}
            onClick={() => setTheme(item.id)}
          >
            <Icon />
          </Button>
        );
      })}
    </div>
  );
};
