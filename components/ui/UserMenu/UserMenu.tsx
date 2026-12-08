'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import styles from './UserMenu.module.css';
import { MOCK_USER } from '../../../lib/constants';
import { useUser } from '../../../providers/UserProvider';

export const UserMenu = () => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { role } = useUser();

  // Закрываем меню при клике вне его области
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={styles['user-menu']} ref={menuRef}>
      <button 
        className={styles['user-menu__trigger']}
        onClick={() => setIsOpen(!isOpen)}
        tabIndex={-1} // <--- УБИРАЕМ ИЗ TAB-НАВИГАЦИИ
      >
        {MOCK_USER.name[0]}
      </button>

      {isOpen && (
        <div className={styles['user-menu__dropdown']}>
          <div className={styles['user-menu__info']}>
            <div className={styles['user-menu__name']}>{MOCK_USER.name}</div>
            <div className={styles['user-menu__role']}>
              {role === 'owner' ? 'Владелец' : 'Флорист'}
            </div>
          </div>
          
          <Link 
            href="/profile" 
            className={styles['user-menu__item']} 
            onClick={() => setIsOpen(false)}
            tabIndex={-1} // <--- УБИРАЕМ ИЗ TAB-НАВИГАЦИИ
          >
            Профиль
          </Link>
          
          <Link 
            href="/settings" 
            className={styles['user-menu__item']} 
            onClick={() => setIsOpen(false)}
            tabIndex={-1} // <--- УБИРАЕМ ИЗ TAB-НАВИГАЦИИ
          >
            Настройки
          </Link>
          
          <button 
            className={`${styles['user-menu__item']} ${styles['user-menu__item--danger']}`} 
            onClick={() => setIsOpen(false)}
            tabIndex={-1} // <--- УБИРАЕМ ИЗ TAB-НАВИГАЦИИ
          >
            Выйти
          </button>
        </div>
      )}
    </div>
  );
};