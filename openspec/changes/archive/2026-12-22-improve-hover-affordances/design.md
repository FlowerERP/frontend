# Design

## Context

Сайдбар использует `SidebarMenuButton` с `hover:bg-sidebar-accent`, а `--sidebar-accent` (`oklch(0.97)`) почти равен `--sidebar` (`oklch(0.985)`). Фильтры используют CSS-модули с разной степенью проработки ховера.

## Decisions

- Для сайдбара добавить unlayered правило в `app/globals.css` для `[data-sidebar="menu-button"][data-active="false"]:hover`: фон `color-mix(in oklab, var(--primary) 12%, transparent)`, цвет `var(--primary)`. Это работает в светлой и тёмной темах и не конфликтует с активным состоянием.
- Для фильтров добавить единообразный ховер: фон `color-mix(in oklab, var(--primary) 10%, transparent)` (или `var(--bg-main)` для карточек-табов) и рамка `var(--primary)` там, где есть рамка; для активных состояний сохранить текущую заливку. В `Tabs` и `stats` использовать тот же приём.
