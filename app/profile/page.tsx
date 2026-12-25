'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, Shield } from 'lucide-react';
import { AuthError, changePassword, updateProfile } from '../../lib/services/auth';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/Input/Input';
import { PasswordInput } from '../../components/ui/PasswordInput/PasswordInput';
import { useUser } from '../../providers/UserProvider';
import { useToast } from '../../providers/ToastProvider';
import styles from './page.module.css';

const ROLE_LABELS = {
  owner: 'Владелец',
  florist: 'Флорист',
} as const;

export default function ProfilePage() {
  const router = useRouter();
  const { user, logout, refreshAuth } = useUser();
  const { showToast } = useToast();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [passwordFormError, setPasswordFormError] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  if (!user) return null;

  const displayName = `${firstName} ${lastName}`.trim() || `${user.firstName} ${user.lastName}`.trim();
  const initial = firstName.trim().charAt(0).toUpperCase() || user.firstName.trim().charAt(0).toUpperCase() || '?';
  const roleLabel = ROLE_LABELS[user.role];

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});
    setFormError(null);

    const nextErrors: Record<string, string> = {};
    if (!firstName.trim()) nextErrors.firstName = 'Укажите имя';
    if (!lastName.trim()) nextErrors.lastName = 'Укажите фамилию';
    if (!email.trim() && !phone.trim()) nextErrors.email = 'Укажите почту или телефон';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);

      return;
    }

    setIsSubmitting(true);
    try {
      const result = await updateProfile(user.id, { firstName, lastName, email, phone });
      await refreshAuth();
      setFirstName(result.user.firstName);
      setLastName(result.user.lastName);
      setEmail(result.user.email ?? '');
      setPhone(result.user.phone ?? '');
      showToast('Профиль обновлён', 'success');
    } catch (error) {
      if (error instanceof AuthError && error.field) {
        setErrors({ [error.field]: error.message });
      } else {
        setFormError(error instanceof Error ? error.message : 'Не удалось сохранить профиль');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordErrors({});
    setPasswordFormError(null);

    const formData = new FormData(event.currentTarget);
    const nextCurrentPassword = String(formData.get('currentPassword') ?? '');
    const nextNewPassword = String(formData.get('newPassword') ?? '');
    const nextConfirmPassword = String(formData.get('confirmPassword') ?? '');
    setCurrentPassword(nextCurrentPassword);
    setNewPassword(nextNewPassword);
    setConfirmPassword(nextConfirmPassword);
    setIsChangingPassword(true);
    try {
      await changePassword(user.id, {
        currentPassword: nextCurrentPassword,
        newPassword: nextNewPassword,
        confirmPassword: nextConfirmPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Пароль изменён', 'success');
    } catch (error) {
      if (error instanceof AuthError && error.field) {
        setPasswordErrors({ [error.field]: error.message });
      } else {
        setPasswordFormError(error instanceof Error ? error.message : 'Не удалось изменить пароль');
      }
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.avatar}>{initial}</div>
        <div className={styles['user-info']}>
          <h1>{displayName}</h1>
          <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Shield size={16} />
            {user.role === 'owner' ? 'Владелец магазина' : 'Флорист'}
          </p>
        </div>
      </div>

      <div className={styles.content}>
        <div>
          <h2 className={styles['section-title']}>Личная информация</h2>
          <form onSubmit={handleSave} noValidate>
            {formError && (
              <p className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            )}

            <div className={styles['form-grid']}>
              <div className="flex flex-col gap-1.5">
                <Input
                  label="Имя"
                  id="name"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                />
                {errors.firstName && <p className="text-xs text-destructive">{errors.firstName}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Input
                  label="Фамилия"
                  id="lastName"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                />
                {errors.lastName && <p className="text-xs text-destructive">{errors.lastName}</p>}
              </div>
              <Input label="Роль" id="role" value={roleLabel} disabled readOnly />
              <div className="flex flex-col gap-1.5">
                <Input
                  label="Почта"
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="owner@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <Input
                  label="Телефон"
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+7 999 123-45-67"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
                {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
              </div>
            </div>

            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '12px' }}>
              Для входа нужны хотя бы почта или телефон. После сохранения сессия будет обновлена.
            </p>

            <div className="mt-5 flex items-center gap-3">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Сохраняем...' : 'Сохранить изменения'}
              </Button>
            </div>
          </form>
        </div>

        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
          <h2 className={styles['section-title']}>Безопасность</h2>
          <form onSubmit={handleChangePassword} noValidate>
            {passwordFormError && (
              <p className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {passwordFormError}
              </p>
            )}
            <div className={styles['form-grid']}>
              <div className="flex flex-col gap-1.5" style={{ gridColumn: '1 / -1' }}>
                <PasswordInput
                  label="Текущий пароль"
                  id="currentPassword"
                  name="currentPassword"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                />
                {passwordErrors.currentPassword && (
                  <p className="text-xs text-destructive">{passwordErrors.currentPassword}</p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <PasswordInput
                  label="Новый пароль"
                  id="newPassword"
                  name="newPassword"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
                {passwordErrors.newPassword && (
                  <p className="text-xs text-destructive">{passwordErrors.newPassword}</p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <PasswordInput
                  label="Подтверждение нового пароля"
                  id="confirmPassword"
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
                {passwordErrors.confirmPassword && (
                  <p className="text-xs text-destructive">{passwordErrors.confirmPassword}</p>
                )}
              </div>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <Button type="submit" disabled={isChangingPassword}>
                {isChangingPassword ? 'Сохраняем...' : 'Изменить пароль'}
              </Button>
            </div>
          </form>
          <button
            className={styles['btn-danger']}
            onClick={handleLogout}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '24px' }}
          >
            <LogOut size={18} /> Выйти из аккаунта
          </button>
        </div>
      </div>
    </div>
  );
}
