# Tasks

## 1. Константы и утилита скидки

- [x] 1.1 Создать `shared/constants/cart.ts` с `QUICK_PURCHASE_QUANTITIES` (25/50/100) и `SALE_DISCOUNT_PERCENTS` (5/10/20)
- [x] 1.2 Создать `lib/utils/discount.ts` с `applyDiscountPercent`

## 2. Быстрое добавление на закупках

- [x] 2.1 В `app/purchases/page.tsx` добавить `handleQuickAdd` и кнопки 25/50/100 на карточке товара с остановкой всплытия клика
- [x] 2.2 Добавить стили кнопок быстрого добавления в `app/purchases/page.module.css`

## 3. Скидка в корзине продаж

- [x] 3.1 В `app/sales/page.tsx` добавить состояние скидки, сохранение для магазина, кнопки 5/10/20 в корзине, пересчёт позиций, итогов, истории продажи и быстрого букета
- [x] 3.2 Добавить стили блока скидки в `app/sales/page.module.css`

## 4. Проверка

- [x] 4.1 Проверить в браузере добавление 25/50/100 на закупках и скидки 5/10/20 в продажах, включая перезагрузку и запись истории
- [x] 4.2 Запустить `npm run lint` и `npx tsc --noEmit`

## Workflow follow-up

- Archive the change after verification so `openspec/specs/sales-and-purchases-cart/spec.md` is created.
