'use client';

import { Droplets, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../../providers/ThemeProvider';
import { Button } from '../button';

const SCHEMES = [
  { id: 'light', icon: Sun, title: 'Светлая' },
  { id: 'dark', icon: Moon, title: 'Тёмная' },
] as const;

export const ThemeSwitcher = () => {
  const { scheme, style, setScheme, toggleStyle } = useTheme();
  const isLiquid = style === 'liquid';

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <div
        className="theme-switcher inline-flex items-center rounded-lg bg-muted p-0.5"
        role="group"
        aria-label="Цветовая схема"
      >
        {SCHEMES.map((item) => {
          const Icon = item.icon;
          const isActive = scheme === item.id;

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
              className={`theme-switcher__btn ${isActive ? 'bg-background text-foreground shadow-sm hover:bg-background' : 'text-muted-foreground'}`}
              onClick={() => setScheme(item.id)}
            >
              <Icon />
            </Button>
          );
        })}
      </div>

      <button
        type="button"
        title={isLiquid ? 'Флэт-дизайн' : 'Ликвид-дизайн'}
        aria-label={isLiquid ? 'Переключить на флэт-дизайн' : 'Переключить на ликвид-дизайн'}
        aria-pressed={isLiquid}
        tabIndex={-1}
        className={`theme-switcher--toggle inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
          isLiquid
            ? 'border-transparent bg-primary text-primary-foreground shadow-sm hover:bg-primary'
            : 'border-border bg-muted text-muted-foreground hover:text-foreground'
        }`}
        onClick={toggleStyle}
      >
        <Droplets className="size-4" />
      </button>
    </div>
  );
};
