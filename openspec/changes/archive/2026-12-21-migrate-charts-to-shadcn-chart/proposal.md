# Proposal

## Why

Сейчас страницы и дашборд используют Recharts напрямую (`AreaChart`, `BarChart`, `XAxis` и т.д.) и локальную упрощённую обёртку `components/ui/chart.tsx`, а рядом остались неиспользуемые самописные `components/ui/Chart/*`. Команда выбрала пакет `shadcn-chart`, чтобы перевести все графики на готовые компоненты `AreaChartComponent` / `BarChartComponent` в стиле shadcn, убрать прямые импорты `recharts` из кода приложения и не поддерживать собственные обёртки.

## What Changes

- Добавляется зависимость `shadcn-chart` (`^0.2.1`); в `app/globals.css` добавляется `@source`, чтобы Tailwind v4 собрал классы из пакета. Глобальные стили пакета (`shadcn-chart/styles`) не подключаются, чтобы не переопределять токены темы приложения.
- `app/stats/page.tsx` переписывается на `AreaChartComponent` (финансовая динамика: продажи и закупки) и `BarChartComponent` (топ цветов и топ букетов, горизонтальные столбцы). Расчёт данных, метрики, переключатель периода, заголовки с иконками, сетка и пустое состояние для букетов сохраняются.
- `components/dashboard/VisitorChart/VisitorChart.tsx` переписывается на `AreaChartComponent` с сохранением вкладок периода.
- Удаляются неиспользуемые после миграции локальные файлы: `components/ui/chart.tsx`, `components/ui/Chart/ChartTooltip.tsx`, `components/ui/Chart/Chart.module.css`.
- Зависимость `recharts` остаётся в проекте как peer-зависимость `shadcn-chart`, но прямых импортов `recharts` в коде приложения не остаётся.

## Capabilities

### New Capabilities

Новых capability нет: изменение является рефакторингом реализации графиков без изменения требований к поведению (в `.openspec.yaml` установлено `skip_specs: true`).

### Modified Capabilities

## Impact

- `package.json`, `package-lock.json`: новая зависимость `shadcn-chart` (транзитивно подтягивает `motion`).
- `app/globals.css`: директива `@source` для классов пакета.
- `app/stats/page.tsx`, `components/dashboard/VisitorChart/VisitorChart.tsx`: перевод графиков на компоненты пакета.
- Удаление мёртвого кода: `components/ui/chart.tsx`, `components/ui/Chart/ChartTooltip.tsx`, `components/ui/Chart/Chart.module.css`.
- Внешний вид: сохраняются карточки, заголовки и сетка; тултипы и легенды рендерит пакет (числа в тултипах форматируются `toLocaleString()` без знака рубля, единицы выносятся в подписи серий/легенды). У горизонтальных столбчатых графиков подписи категорий сокращаются с многоточием (до 12 символов), а контейнер стал выше (400px), чтобы компенсировать узкую ось категорий пакета (60px) и исключить наложение подписей.
- Данные, сервисы, API и маршруты не меняются.
