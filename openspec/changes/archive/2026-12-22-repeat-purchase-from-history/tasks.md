# Tasks

## 1. Модалка повторения закупки

- [x] 1.1 Создать `components/history/RepeatPurchaseModal/RepeatPurchaseModal.tsx` и CSS-модуль: позиции закупки, изменение количества через `Counter`, итоговая сумма, предупреждение о замене активной заявки
- [x] 1.2 Подключить модалку в `app/history/page.tsx`: кнопка с иконкой `RotateCcw` в строке закупки с позициями, создание активной заявки через `requestService.saveActiveRequest` и событие `request-updated`

## 2. Вёрстка строки истории

- [x] 2.1 Перестроить строку истории (ссылка + кнопка повтора без вложенных интерактивных элементов) и проверить, что длинный состав обрезается троеточием в одну строку на узкой и широкой ширине
- [x] 2.2 Добавить стили кнопки повтора и контейнера строки в `app/history/page.module.css`

## 3. Проверка

- [x] 3.1 Проверить в браузере: открытие модалки, изменение количества, подтверждение, появление активной заявки на `/stock` и `/`
- [x] 3.2 Запустить `npm run lint` и `npx tsc --noEmit` и убедиться в отсутствии ошибок

## Workflow follow-up

- Archive the change after verification so `openspec/specs/operation-history/spec.md` reflects the repeat purchase behavior.
