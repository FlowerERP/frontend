# Design: add-stats-two-year-mock-data

## Context

`app/stats/page.tsx` получает историю активного магазина через `historyService.getHistory()` и строит подразделы «Общая статистика», «Праздники» и «Магазины». Для магазинов история берётся из `historyService.getHistory(store.id)`. Реальные данные могут быть пустыми; моковую историю нельзя записывать в хранилище, чтобы не затрагивать остальные экраны.

## Goals / Non-Goals

- Goals: наполнить все три подраздела `/stats` детерминированными моковыми данными за последние 2 года, не изменяя реальную историю и другие страницы.
- Non-Goals: менять `historyService`, формат `OperationRecord`, логику расчёта статистики и праздничных периодов.

## Decisions

- Новый модуль `lib/utils/stats-mock.ts` экспортирует:
  - `createStatsMockHistory(storeId, referenceDate)` — детерминированная генерация записей `OperationRecord` за скользящее окно 24 месяца от `referenceDate` (включительно по сегодняшний день) с записями newest-first, как в `historyService.addRecord`. Seed зависит от `storeId`, поэтому у каждого магазина свои показатели.
  - `mergeOperationRecords(mockHistory, realHistory)` — объединение без дублей (моковые id с префиксом `stats-mock-`) и сортировка по дате по убыванию.
- Генерация календарных дней с продажами (1–3 чека в день) и периодическими закупками; позиции содержат цветы и букеты (`BOUQUET_TYPE_ID`), цены и закупочные цены для расчёта прибыли, назначенных сотрудников. В праздничные периоды (конец февраля — 8 марта, начало октября, конец ноября) применяется сезонный коэффициент, чтобы праздничные графики были выраженными.
- В `app/stats/page.tsx` моковая история вычисляется в `useMemo` и объединяется с реальной:
  - активный магазин: `mergeOperationRecords(createStatsMockHistory(activeStoreId, now), history)` — используется для «Общей статистики» и «Праздников»;
  - каждый магазин: `mergeOperationRecords(createStatsMockHistory(store.id, now), realStoreHistory)` — используется для «Магазинов».
- Моковые записи создаются только в памяти страницы и никогда не передаются в `historyService`/`localStorage`.
