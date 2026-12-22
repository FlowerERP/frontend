# Design

## Context

В светлой теме все активные состояния используют `--primary: oklch(0.205 0 0)`; в тёмной теме основной тон поверхностей после предыдущего изменения — `oklch(0.195–0.25)`.

## Decision

В `:root` (`app/globals.css`) задать:

- `--primary: oklch(0.25 0 0)` — совпадает с карточками/панелями тёмной темы;
- `--primary-hover: oklch(0.32 0 0)` — чуть светлее для наведения;
- `--sidebar-primary`, `--secondary-foreground`, `--accent-foreground`, `--sidebar-accent-foreground` — `oklch(0.25 0 0)` для согласованности.

`--primary-foreground` остаётся `oklch(0.985 0 0)`, контраст сохраняется. Тёмная тема не затрагивается.
