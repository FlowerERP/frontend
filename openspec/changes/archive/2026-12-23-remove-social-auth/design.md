# Design: remove-social-auth

- Из `app/login/page.tsx` убираются `SOCIAL_PROVIDERS`, `signInWithProvider`, состояние `pendingProvider`, обработчик `handleSocialLogin` и разметка социальных кнопок; `isLoading` равен `isSubmitting`.
- Файл `lib/services/auth-providers.ts` удаляется.
- Из `lib/services/auth.ts` удаляется `loginOrRegisterProviderUser` и поле `provider` в `toSessionUser`.
- Из `lib/types.ts` удаляются тип `SocialProvider` и поля `provider`/`providerId` у `User` и `SessionUser`.
- Неиспользуемые CSS-классы `.divider`, `.socialList`, `.socialButton` удаляются из `AuthLayout.module.css`.
