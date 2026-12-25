'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Input } from '../../components/ui/Input/Input';
import { PasswordInput } from '../../components/ui/PasswordInput/PasswordInput';
import { Button } from '../../components/ui/button';
import { AuthError, registerOwner } from '../../lib/services/auth';
import { useUser } from '../../providers/UserProvider';
import styles from '../../components/auth/AuthLayout.module.css';

export default function RegisterPage() {
  const router = useRouter();
  const { refreshAuth } = useUser();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
      await registerOwner({ firstName, lastName, identifier, password });
      await refreshAuth();
      router.replace('/subscription');
    } catch (error) {
      if (error instanceof AuthError && error.field) {
        setErrors({ [error.field]: error.message });
      } else {
        setFormError(error instanceof Error ? error.message : 'Не удалось зарегистрироваться');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Регистрация владельца" subtitle="Создайте аккаунт, чтобы открыть свой первый магазин">
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        {formError && <div className={styles.formError}>{formError}</div>}

        <div className={styles.field}>
          <Input
            label="Имя"
            id="register-first-name"
            type="text"
            autoComplete="given-name"
            placeholder="Иван"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
          {errors.firstName && <p className={styles.fieldError}>{errors.firstName}</p>}
        </div>

        <div className={styles.field}>
          <Input
            label="Фамилия"
            id="register-last-name"
            type="text"
            autoComplete="family-name"
            placeholder="Иванов"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
          {errors.lastName && <p className={styles.fieldError}>{errors.lastName}</p>}
        </div>

        <div className={styles.field}>
          <Input
            label="Почта или телефон"
            id="register-identifier"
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
            id="register-password"
            autoComplete="new-password"
            placeholder="Минимум 8 символов"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          {errors.password && <p className={styles.fieldError}>{errors.password}</p>}
        </div>

        <Button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? 'Создаём аккаунт...' : 'Зарегистрироваться'}
        </Button>
      </form>

      <p className={styles.links}>
        Уже есть аккаунт?{' '}
        <Link href="/login" className={styles.link}>
          Войти
        </Link>
      </p>
    </AuthLayout>
  );
}
