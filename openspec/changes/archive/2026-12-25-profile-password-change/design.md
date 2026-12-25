# Design: Profile password change

## Approach

- В `lib/services/auth.ts` добавить `changePassword(userId, { currentPassword, newPassword, confirmPassword })` с типом результата `Promise<void>`. Валидация выполняется в модели через `AuthError` с полями `currentPassword`, `newPassword`, `confirmPassword`.
- Проверка текущего пароля переиспользует существующую приватную `verifyPassword`, новый хеш создаётся через `hashPassword`, обновление пользователя — через `readUsers`/`writeUsers`.
- На `/profile` добавить форму в блоке «Безопасность» над кнопкой выхода: три `PasswordInput` (текущий пароль, новый пароль, подтверждение), ошибки под полями и общий `formError`.
- Общая валидация контактов в `updateProfile` не меняется; после успешной смены пароля сессия остаётся действительной.
