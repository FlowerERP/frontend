'use client';

import { User, LogOut, Shield } from 'lucide-react';
import { useUser } from '../../providers/UserProvider';
import { MOCK_USER } from '../../lib/constants';
import { Input } from '../../components/ui/Input/Input';
import styles from './page.module.css';

export default function ProfilePage() {
  const { role } = useUser();

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.avatar}>
          {MOCK_USER.name[0]}
        </div>
        <div className={styles['user-info']}>
          <h1>{MOCK_USER.name}</h1>
          <p style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Shield size={16} />
            {role === 'owner' ? 'Владелец магазина' : 'Флорист'}
          </p>
        </div>
      </div>

      <div className={styles.content}>
        <div>
          <h2 className={styles['section-title']}>Личная информация</h2>
          <div className={styles['form-grid']}>
            <Input label="Имя" id="name" defaultValue={MOCK_USER.name} disabled />
            <Input label="Роль" id="role" defaultValue={role === 'owner' ? 'Владелец' : 'Флорист'} disabled />
            <Input label="Email" id="email" defaultValue="elena@flowershop.ru" disabled />
            <Input label="Телефон" id="phone" defaultValue="+7 (999) 123-45-67" disabled />
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '12px' }}>
            * Редактирование профиля будет доступно после интеграции с бэкендом.
          </p>
        </div>

        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
          <h2 className={styles['section-title']}>Безопасность</h2>
          <button 
            className={styles['btn-danger']} 
            onClick={() => alert('Функция выхода будет доступна после интеграции с бэкендом.')}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <LogOut size={18} /> Выйти из аккаунта
          </button>
        </div>
      </div>
    </div>
  );
}