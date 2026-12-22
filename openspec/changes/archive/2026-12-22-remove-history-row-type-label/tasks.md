# Tasks

## 1. Состав заказа в списке истории

- [x] 1.1 Добавить хелпер `formatOperationComposition` в `lib/utils/format.ts` и проверить его на обычных позициях и быстром букете
- [x] 1.2 Убрать метку типа операции из `app/history/page.tsx` и вывести состав заказа в строке списка; проверить отображение на обеих вкладках
- [x] 1.3 Добавить стиль строки состава в `app/history/page.module.css` и проверить длинный состав на обрезку/перенос

## 2. Проверка качества

- [x] 2.1 Запустить `npm run lint` и `npx tsc --noEmit` и убедиться в отсутствии ошибок

## Workflow follow-up

- Archive the change after verification so `openspec/specs/operation-history/spec.md` reflects the updated history rows.
