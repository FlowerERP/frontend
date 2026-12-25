'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Input } from '../../components/ui/Input/Input';
import { PasswordInput } from '../../components/ui/PasswordInput/PasswordInput';
import { Button } from '../../components/ui/button';
import { AuthError, login } from '../../lib/services/auth';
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

  const nextPath = resolveNextPath(searchParams.get('next'));
  const isLoading = isSubmitting;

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
          <PasswordInput
            label="Пароль"
            id="login-password"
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
