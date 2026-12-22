# Tasks: holidays-stats-year-comparison

- [x] 1. Заменить `buildHolidayTimeline` на `buildHolidayComparison` в `lib/utils/holidays.ts` с группировкой продаж по дням периода и годам.
- [x] 2. Обновить `app/stats/page.tsx`: строить для каждого праздника серии по годам, динамический `ChartConfig` и цвета, вывести легенду/тултип по годам.
- [x] 3. Обновить подписи/стили графика праздника при необходимости.
- [x] 4. Проверить в браузере на данных за несколько лет, выполнить `npx tsc --noEmit`, `npm run lint`, валидацию и архивацию OpenSpec.
