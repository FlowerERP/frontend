## Context

`app/page.tsx` рендерит дашборд: блок быстрых действий `dashboard__actions` и секцию «Последние продажи» на основе `historyService.getHistory()` (те же записи, что в `/history`).

## Decisions

- Удалить разметку `dashboard__actions` и неиспользуемые стили `.dashboard__actions`, `.quick-action-btn*`, а также импорт `ShoppingCart`.
- Заменить контейнер записи в «Последние продажи» на `Link href={`/history/${sale.id}`}` с сохранением визуального оформления и добавлением hover/курсора.

## Risks

- Нет: детальный маршрут `/history/[id]` уже существует и используется историей операций.
