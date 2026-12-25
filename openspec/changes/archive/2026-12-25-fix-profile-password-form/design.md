# Design: Fix profile password form

## Approach

- В `app/profile/page.tsx` для блока смены пароля использовать сетку: поле текущего пароля с `gridColumn: '1 / -1'`, ниже — новый пароль и подтверждение в двух колонках.
- Добавить `name="currentPassword"`, `name="newPassword"`, `name="confirmPassword"` и читать значения через `new FormData(event.currentTarget)` при отправке; контролируемое состояние остаётся для отображения и очистки.
- В `changePassword` пустой новый пароль валидировать отдельным сообщением «Введите новый пароль».
