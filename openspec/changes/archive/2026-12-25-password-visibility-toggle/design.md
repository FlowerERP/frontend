# Design: Password visibility toggle

## Approach

- Создать переиспользуемый `PasswordInput` в `components/ui/PasswordInput` с той же подписью поля, что и `Input`: `label`, `id` и пропсы input. Внутри он управляет состоянием `isVisible` (по умолчанию `false`) и переключает `type` между `password` и `text`.
- Кнопка-переключатель находится внутри поля справа, имеет `type="button"`, `aria-label` «Показать пароль» / «Скрыть пароль» и иконку `Eye` / `EyeOff`.
- Заменить поля пароля в `app/login/page.tsx`, `app/register/page.tsx` и `app/invite/[token]/page.tsx` на `PasswordInput`.
- Состояние `password` в формах не меняется: компонент управляет только видимостью значения.
