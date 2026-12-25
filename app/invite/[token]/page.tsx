'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { AuthLayout } from '../../../components/auth/AuthLayout';
import { Input } from '../../../components/ui/Input/Input';
import { PasswordInput } from '../../../components/ui/PasswordInput/PasswordInput';
import { Button } from '../../../components/ui/button';
import { useIsHydrated } from '../../../lib/hooks/useIsHydrated';
import { AuthError, getUserById, registerEmployee } from '../../../lib/services/auth';
import { getInviteState } from '../../../lib/services/invites';
import { InviteStatus } from '../../../lib/types';
import { useUser } from '../../../providers/UserProvider';
import styles from '../../../components/auth/AuthLayout.module.css';

const INVITE_ERROR_MESSAGES: Record<Exclude<InviteStatus, 'active'> | 'missing', string> = {
  used: 'Это приглашение уже использовано. Войдите в аккаунт или запросите новую ссылку у владельца.',
  revoked: 'Это приглашение было отозвано владельцем. Запросите новую ссылку.',
  expired: 'Срок действия приглашения истёк (7 дней). Запросите новую ссылку у владельца.',
  missing: 'Приглашение не найдено. Проверьте ссылку или запросите новую у владельца.',
};

export default function InvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const { refreshAuth } = useUser();
  const isHydrated = useIsHydrated();
  const tokenParam = params?.token;
  const token = Array.isArray(tokenParam) ? tokenParam[0] : tokenParam ?? '';

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isHydrated) {
    return <div className={styles.loading}>Проверяем приглашение...</div>;
  }

  const inviteState = getInviteState(token);

  if (!inviteState.invite || inviteState.status !== 'active') {
    const errorStatus =
      inviteState.status === 'active' ? 'missing' : inviteState.status;
    const message = INVITE_ERROR_MESSAGES[errorStatus];

    return (
      <AuthLayout title="Регистрация сотрудника">
        <div className={styles.errorState}>
          <h2 className={styles.errorState__title}>Приглашение недействительно</h2>
          <p className={styles.errorState__text}>{message}</p>
          <Link href="/login" className={styles.link}>
            Перейти ко входу
          </Link>
        </div>
      </AuthLayout>
    );
  }

  const owner = getUserById(inviteState.invite.ownerId);
  const ownerName = owner ? `${owner.firstName} ${owner.lastName}`.trim() : 'владелец магазина';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    if (!firstName.trim()) nextErrors.firstName = 'Укажите имя';
    if (!lastName.trim()) nextErrors.lastName = 'Укажите фамилию';
    if (!identifier.trim()) nextErrors.identifier = 'Введите почту или телефон';
    if (!password) nextErrors.password = 'Введите пароль';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await registerEmployee({ token, firstName, lastName, identifier, password });
      await refreshAuth();
      router.replace('/');
    } catch (error) {
      if (error instanceof AuthError && error.field) {
        setErrors({ [error.field]: error.message });
      } else {
        setFormError(error instanceof Error ? error.message : 'Не удалось завершить регистрацию');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Регистрация сотрудника"
      subtitle={`Вас приглашает ${ownerName}. Заполните данные, чтобы начать работу.`}
    >
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {formError && <div className={styles.formError}>{formError}</div>}

        <div className={styles.field}>
          <Input
            label="Имя"
            id="invite-first-name"
            type="text"
            autoComplete="given-name"
            placeholder="Анна"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
          {errors.firstName && <p className={styles.fieldError}>{errors.firstName}</p>}
        </div>

        <div className={styles.field}>
          <Input
            label="Фамилия"
            id="invite-last-name"
            type="text"
            autoComplete="family-name"
            placeholder="Петрова"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
          {errors.lastName && <p className={styles.fieldError}>{errors.lastName}</p>}
        </div>

        <div className={styles.field}>
          <Input
            label="Почта или телефон"
            id="invite-identifier"
            type="text"
            autoComplete="username"
            placeholder="florist@example.com или +7 999 123-45-67"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
          />
          {errors.identifier && <p className={styles.fieldError}>{errors.identifier}</p>}
        </div>

        <div className={styles.field}>
          <PasswordInput
            label="Пароль"
            id="invite-password"
            autoComplete="new-password"
            placeholder="Минимум 8 символов"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {errors.password && <p className={styles.fieldError}>{errors.password}</p>}
        </div>

        <Button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? 'Регистрируем...' : 'Зарегистрироваться'}
        </Button>
      </form>
    </AuthLayout>
  );
}
