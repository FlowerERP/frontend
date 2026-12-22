# Design

## Профиль

- В `lib/services/auth.ts` добавляется `updateProfile(userId, input)`: валидирует имя, фамилию, почту и телефон (формат, уникальность среди других пользователей, хотя бы один контакт), обновляет запись пользователя и вызывает `issueSession` для перевыпуска JWT с новыми данными. Токен перезаписывается в `localStorage`, кэшированная сессия обновляется, отправляется событие `auth-updated`.
- Страница `/profile` получает редактируемые поля имени, фамилии, почты и телефона, кнопку «Сохранить изменения», состояния загрузки и ошибок по полям; роль остаётся недоступной для изменения.

## Магазины

- Используется существующий `updateStore` из `lib/services/stores.ts` с проверкой пустого и уникального названия.
- Новый переиспользуемый компонент `components/stores/StoreEditModal.tsx` на основе `Modal` с полями названия и адреса; подключается на `/stores` (кнопка редактирования в карточке) и `/stores/<id>` (кнопка в заголовке страницы).

## Модальное подтверждение

- Новый компонент `components/ui/ConfirmDialog/ConfirmDialog.tsx` на основе `Dialog`: заголовок, описание, кнопки «Отмена» и подтверждения (опасное действие — `destructive`). Закрытие или отмена не выполняют действие.
- Заменяются все вызовы `window.confirm`/`confirm` в: `app/stores/page.tsx`, `app/assortment/page.tsx`, `app/stock/page.tsx`, `app/settings/page.tsx`, `components/employees/EmployeesTab.tsx`, `components/employees/ScheduleTab.tsx`.
