# Proposal: Reminders calendar and notifications

## Why

Владельцу и флористу нужно заранее помнить об отложенных заказах на конкретные даты и вовремя докупать заканчивающиеся товары. Сейчас для этого нет ни календаря напоминаний, ни центра уведомлений в шапке.

## What Changes

- В шапке между переключателем темы и меню профиля появляется иконка колокольчика с выпадающим списком уведомлений и счётчиком непрочитанных.
- Добавляется страница `/reminders` с календарём на месяц в стиле Apple Calendar: у каждой даты есть кнопка «+» для создания отложенного заказа на этот день.
- В форме отложенного заказа указываются название, дата, состав ассортимента с количеством, смещение напоминания (за 1 день, за 3 дня, за неделю) и время напоминания.
- Когда наступает момент напоминания, уведомление появляется в колокольчике (и всплывает тостом, если приложение открыто). Уведомления можно отметить прочитанными.
- Для товаров с остатком меньше 10 шт. формируются уведомления о том, что товар заканчивается и его пора докупить.
- Пункт «Напоминания» добавляется в боковую навигацию группы «Торговля» для владельца и флориста.

## Impact

- `lib/types.ts`, `shared/constants/notifications.ts`
- `lib/services/reminders.ts`, `lib/services/notification-reads.ts`
- `lib/utils/reminders.ts`, `lib/utils/notifications.ts`
- `components/ui/NotificationsMenu/NotificationsMenu.tsx`
- `components/reminders/ReminderCalendar/*`, `components/reminders/ReminderFormModal/*`
- `app/reminders/page.tsx`, `app/reminders/page.module.css`
- `components/layout/Header/Header.tsx`, `components/layout/AuthGate/AuthGate.tsx`
- `lib/constants.ts`, `app/stock/page.tsx`
- `openspec/specs/sales-and-purchases-cart/spec.md` не затрагивается; обновляются спеки уведомлений и навигации.
