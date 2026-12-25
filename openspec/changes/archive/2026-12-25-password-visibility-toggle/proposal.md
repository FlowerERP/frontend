# Proposal: Password visibility toggle

## Why

На формах входа и регистрации пароль всегда скрыт, и пользователь не может проверить введённые символы перед отправкой. Нужна кнопка-«глазик» для показа и повторного скрытия пароля.

## What Changes

- В полях пароля на `/login`, `/register` и в форме регистрации сотрудника по приглашению `/invite/<token>` добавляется кнопка-глазик.
- По умолчанию пароль скрыт; нажатие на глазик показывает пароль, повторное нажатие скрывает его.

## Impact

- `components/ui/PasswordInput/PasswordInput.tsx`, `components/ui/PasswordInput/PasswordInput.module.css`
- `app/login/page.tsx`, `app/register/page.tsx`, `app/invite/[token]/page.tsx`
- `openspec/specs/user-auth/spec.md`
