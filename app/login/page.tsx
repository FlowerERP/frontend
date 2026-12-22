'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Input } from '../../components/ui/Input/Input';
import { Button } from '../../components/ui/button';
import { AuthError, login } from '../../lib/services/auth';
import { SOCIAL_PROVIDERS, signInWithProvider } from '../../lib/services/auth-providers';
import { SocialProvider } from '../../lib/types';
import { useUser } from '../../providers/UserProvider';
import styles from '../../components/auth/AuthLayout.module.css';

const resolveNextPath = (value: string | null): string => {
  if (value && value.startsWith('/') && !value.startsWith('//')) return value;

  return '/';
};

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAuth } = useUser();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<SocialProvider | null>(null);

  const nextPath = resolveNextPath(searchParams.get('next'));
  const isLoading = isSubmitting || pendingProvider !== null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    if (!identifier.trim()) nextErrors.identifier = 'Введите почту или телефон';
    if (!password) nextErrors.password = 'Введите пароль';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await login(identifier, password);
      await refreshAuth();
      router.replace(nextPath);
    } catch (error) {
      if (error instanceof AuthError && error.field) {
        setErrors({ [error.field]: error.message });
      } else {
        setFormError(error instanceof Error ? error.message : 'Не удалось войти');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSocialLogin = async (providerId: SocialProvider) => {
    setFormError(null);
    setPendingProvider(providerId);
    try {
      await signInWithProvider(providerId);
      await refreshAuth();
      router.replace('/');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Не удалось войти через соцсеть');
    } finally {
      setPendingProvider(null);
    }
  };

  return (
    <AuthLayout title="Вход в аккаунт" subtitle="Войдите, чтобы управлять магазинами и сотрудниками">
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {formError && <div className={styles.formError}>{formError}</div>}

        <div className={styles.field}>
          <Input
            label="Почта или телефон"
            id="login-identifier"
            type="text"
            autoComplete="username"
            placeholder="owner@example.com или +7 999 123-45-67"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
          />
          {errors.identifier && <p className={styles.fieldError}>{errors.identifier}</p>}
        </div>

        <div className={styles.field}>
          <Input
            label="Пароль"
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Введите пароль"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {errors.password && <p className={styles.fieldError}>{errors.password}</p>}
        </div>

        <Button type="submit" className={styles.submit} disabled={isLoading}>
          {isSubmitting ? 'Входим...' : 'Войти'}
        </Button>
      </form>

      <div className={styles.divider}>или войдите через</div>

      <div className={styles.socialList}>
        {SOCIAL_PROVIDERS.map((provider) => (
          <Button
            key={provider.id}
            type="button"
            variant="outline"
            className={styles.socialButton}
            disabled={isLoading}
            onClick={() => handleSocialLogin(provider.id)}
          >
            {pendingProvider === provider.id ? 'Подключение...' : `Войти через ${provider.label}`}
          </Button>
        ))}
      </div>

      <p className={styles.links}>
        Нет аккаунта?{' '}
        <Link href="/register" className={styles.link}>
          Зарегистрироваться
        </Link>
      </p>
    </AuthLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.loading}>Загрузка формы входа...</div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
