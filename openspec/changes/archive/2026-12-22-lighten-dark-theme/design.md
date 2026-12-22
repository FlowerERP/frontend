# Design

## Context

Тема переключается классом `.dark` на `document.documentElement` (`providers/ThemeProvider.tsx`), палитра задана в `app/globals.css`. Дополнительно есть устаревший файл `styles/variables.css` с `[data-theme="dark"]`.

## Decision

Сдвинуть светлоту (`oklch` L) вверх примерно на 0.04–0.05 для тёмной палитры:

- `--background`: `0.145` → `0.195`
- `--bg-main`: `0.145` → `0.18`
- `--sidebar`: `0.205` → `0.235`
- `--card`, `--popover`: `0.205` → `0.25`
- `--secondary`, `--muted`, `--accent`, `--sidebar-accent`: `0.269` → `0.31`
- `--border`: `1 0 0 / 10%` → `1 0 0 / 12%`
- `--muted-foreground`: `0.708` → `0.74`

Синхронизировать значения в `styles/variables.css` для `[data-theme="dark"]` на случай использования этого селектора.
