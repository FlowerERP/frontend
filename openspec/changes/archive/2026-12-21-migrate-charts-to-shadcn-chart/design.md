# Design

## Context

См. `proposal.md` — Why. Текущее состояние:

- `app/stats/page.tsx` импортирует `AreaChart`, `Area`, `XAxis`, `YAxis`, `CartesianGrid`, `BarChart`, `Bar`, `Legend` из `recharts` и использует локальные `ChartContainer`, `ChartTooltip`, `ChartTooltipContent`, `ChartLegendContent` из `@/components/ui/chart`; заголовки карточек и высота (`chart-body` 300px) задаются CSS-модулем.
- `components/dashboard/VisitorChart/VisitorChart.tsx` аналогично использует `recharts` напрямую и локальную обёртку, обёрнут в `Card` с вкладками периода; компонент сейчас нигде не импортируется.
- `components/ui/chart.tsx` — локальная копия shadcn-обёртки; `components/ui/Chart/ChartTooltip.tsx` и `Chart.module.css` — старый самописный вариант, не используется.
- В `app/globals.css` уже определены shadcn-токены (`--background`, `--card`, `--chart-1…5`, `--radius`, `@theme inline`), Tailwind v4 и `tw-animate-css` подключены.
- `package.json`: `recharts@^3.11.3`, `react@19.3.1`, `lucide-react@^1.88.0`, `tailwindcss@4.3.3`, `tw-animate-css@^1.5.0`; все peer-зависимости `shadcn-chart` (`react>=18`, `recharts>=2`, `tailwindcss>=4`, `lucide-react>=0.400`, `tw-animate-css>=1`) уже удовлетворены.

## Goals / Non-Goals

**Goals:**
- Убрать прямые импорты `recharts` из кода приложения и рендерить все графики через `AreaChartComponent` / `BarChartComponent` из `shadcn-chart`.
- Сохранить текущие данные, расчёты, заголовки с иконками, сетку, высоту карточек и поведение вкладок/пустых состояний.
- Настроить Tailwind так, чтобы утилитарные классы из `node_modules/shadcn-chart` попадали в сборку, не ломая палитру приложения.

**Non-Goals:**
- Изменение бизнес-логики, агрегации статистики, сервисов или формата данных.
- Добавление новых типов графиков (Pie, Line, Radial) и новых страниц.
- Перевод остальных компонентов проекта на shadcn (вне графиков).
- Удаление `recharts` из зависимостей: он нужен как peer `shadcn-chart`.

## Decisions

### 1. Пакет `shadcn-chart` (`^0.2.1`) как источник компонентов графиков
Используем экспортируемые `AreaChartComponent` и `BarChartComponent` (варианты, конфиг, тултипы, легенда, сетка, оси уже встроены). Альтернатива — оставить официальный локальный `components/ui/chart.tsx` и Recharts-примитивы — отклонена, так как пользователь выбрал пакет `shadcn-chart` и хочет готовые компоненты без прямых импортов Recharts. Транзитивная зависимость `motion` принимается как часть пакета.

### 2. Стили пакета: `@source` вместо импорта `shadcn-chart/styles`
В `app/globals.css` добавляем `@source "../node_modules/shadcn-chart/dist";`, чтобы Tailwind v4 сканировал классы пакета. `shadcn-chart/styles` не импортируем: он заново импортирует `tailwindcss` и переопределяет `:root`/`.dark` токены, что может изменить палитру приложения. Проверяем в браузере, что утилиты пакета (фон карточек, тултипов, цвета осей) применились; если каких-то классов не хватает — корректируем путь `@source`.

### 3. Сохранение существующих карточек и заголовков
Компоненты пакета рендерят собственную `Card` (`data-slot="card"`, `bg-card`, `border`, `py-6`, `gap-6`, `shadow-sm`) и `ChartContainer` с `aspect-video`. Чтобы не менять привычный вид страниц (заголовки с иконками, `.chart-card`/`.chart-body` из CSS-модулей, высота 300px) и не плодить двойные карточки, передаём компонентам графиков `className` с Tailwind-утилитами, которые через `twMerge` внутри `Card` обнуляют внешнюю обёртку и растягивают график на контейнер:
- сброс карточки: `h-full gap-0 rounded-none border-0 bg-transparent py-0 shadow-none`;
- сброс внутренних отступов `CardContent`: `[&_[data-slot=card-content]]:px-0`;
- растягивание `ChartContainer` на родителя: `[&_[data-slot=chart]]:aspect-auto [&_[data-slot=chart]]:h-full`.

Строка классов выносится в `shared/constants/chart.ts` (`EMBEDDED_CHART_CLASS`) и переиспользуется в обеих страницах. Альтернатива — использовать карточки пакета как есть — отклонена: теряются иконки в заголовках и меняется высота/оформление страницы статистики.

### 4. Конфигурация и данные графиков
- `app/stats/page.tsx`, «Финансовая динамика»: `AreaChartComponent`, `xAxisKey="date"`, `xAxisFormatter={(value) => String(value)}` (по умолчанию пакет обрезает подпись до 3 символов), `yAxisConfig={{ hide: true }}`, `showLegend`, `variant="gradient"`/`useGradient`, `chartConfig` для `sales` (`Продажи, ₽`, `var(--chart-1)`) и `purchases` (`Закупки, ₽`, `var(--chart-2)`). `timelineData` не меняется.
- `app/stats/page.tsx`, «Самые продаваемые цветы» и «Продажи букетов»: `BarChartComponent`, `layout="vertical"` (в терминах Recharts это горизонтальные столбцы), `xAxisKey="name"`, `xAxisFormatter={formatCategoryLabel}` (сокращение длинных названий до 12 символов с `…`, см. риски), `yAxisConfig={{ dataKey: 'name', hide: true }}` (скрывает числовую ось, как было), `chartConfig` с ключом `count` (`Продано, шт`, `var(--chart-1)` / `var(--chart-2)`), `showLegend={false}`. Пустой случай букетов сохраняет существующую заглушку.
- Для столбчатых графиков контейнер `.chart-body` дополняется модификатором `.chart-body--bars` с высотой 400px (и на мобильных тоже): это даёт по 40px на строку для 10 категорий при двухстрочных подписях.
- В `EMBEDDED_CHART_CLASS` добавляется `[&_.recharts-cartesian-axis-tick-value]:fill-muted-foreground!` и `[&_.recharts-cartesian-axis-tick-value]:text-[10px]`: Recharts 3 задаёт цвет подписей осей инлайновым стилем и использует класс `recharts-cartesian-axis-tick-value` вместо ожидаемого пакетом селектора, поэтому без `!important` подписи оставались `#666` и в тёмной теме; уменьшенный на 2px шрифт подписей осей позволяет 12-символьным названиям на узкой оси (60px) помещаться по ширине.
- `components/dashboard/VisitorChart/VisitorChart.tsx`: `AreaChartComponent` с `xAxisKey="date"`, `xAxisFormatter={(value) => String(value)}`, `yAxisConfig={{ hide: true }}`, `showLegend`, `variant="gradient"`, конфиг `mobile`/`desktop`; внешняя `Card` с `Tabs` сохраняется, внутрь `CardContent` рендерится график с `EMBEDDED_CHART_CLASS`.
- Тип `ChartConfig` и компоненты импортируются из `shadcn-chart`; локальный `components/ui/chart.tsx` больше не используется.

### 5. Очистка
После переписывания проверяем `rg "from 'recharts'" app components` (должно быть пусто) и удаляем `components/ui/chart.tsx`, `components/ui/Chart/ChartTooltip.tsx`, `components/ui/Chart/Chart.module.css`. `recharts` в `package.json` оставляем как peer `shadcn-chart`.

## Risks / Trade-offs

- **Пакет 0.x и транзитивная `motion`** → фиксируем диапазон `^0.2.1`, проверяем сборку и рендер в браузере; при проблемах можно откатить только изменение зависимостей.
- **Tailwind не увидит классы из `node_modules`** → добавляем `@source`; проверяем в браузере, что тултипы/легенды/карточки стилизованы, а не «голые».
- **Высота графиков** (`aspect-video` внутри пакета против фиксированных 300px/400px) → переопределяем через `[&_[data-slot=chart]]:aspect-auto [&_[data-slot=chart]]:h-full`; проверяем на широком и узком экране, при необходимости корректируем классы.
- **Тултипы пакета не принимают кастомный форматтер** → суммы в тултипе показываются числом без знака рубля; единицы выносим в подписи серий/легенды («Продажи, ₽» / «Закупки, ₽», «Продано, шт»). Это осознанное незначительное отличие от текущего формата.
- **Прямые импорты `recharts` остаются внутри пакета** → это ожидаемо: `shadcn-chart` построен на Recharts и требует его как peer-зависимость.
- **Узкая ось категорий пакета (60px) и перенос подписей** → длинные названия цветов/букетов переносятся в 2–3 строки и накладываются друг на друга при 10 категориях; поэтому подписи категорий сокращаются до 12 символов с `…`, а высота столбчатых графиков увеличена до 400px. Полное название на оси не показывается; это ограничение готового `BarChartComponent` (ширина `YAxis` в пакете не настраивается).
- **`shadcn-chart/styles` не подключается** → если каких-то токенов/классов пакета не хватит, добавляем точечные стили в `app/globals.css`, а не импортируем весь файл (чтобы не перетереть тему приложения).

## Migration Plan

1. Установить `shadcn-chart`, добавить `@source` в `app/globals.css`.
2. Переписать `VisitorChart` и `app/stats/page.tsx` на компоненты пакета.
3. Удалить неиспользуемые локальные обёртки и проверить отсутствие прямых импортов `recharts`.
4. Проверить `tsc --noEmit` (в рамках новых/изменённых файлов), ESLint, сборку/рендер страницы `/stats` в браузере (светлая и тёмная темы), тултипы, легенду, пустой случай букетов.
5. Откат: вернуть предыдущие версии `app/stats/page.tsx`, `VisitorChart.tsx`, `app/globals.css`, локальные `components/ui/chart.tsx` и `components/ui/Chart/*`, убрать `shadcn-chart` из `package.json`/lock-файла.
