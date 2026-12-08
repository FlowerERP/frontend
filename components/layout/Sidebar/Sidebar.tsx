'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Sidebar.module.css';
import { NAVIGATION, MOCK_USER } from '../../../lib/constants'; 
import { useUser } from '../../../providers/UserProvider';

export const Sidebar = () => {
  const pathname = usePathname();
  const { role } = useUser();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebar__logo}>
        {/* Заменили эмодзи на иконку цветка */}
        <span style={{ fontSize: '1.5rem', color: 'var(--primary)' }}>🌺</span> 
        Flower Shop
      </div>

      <div className={styles.sidebar__nav_container}>
        {NAVIGATION.map((group, index) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(role));
          
          if (visibleItems.length === 0) return null;

          return (
            <div key={index} className={styles.sidebar__group}>
              {group.title && <div className={styles.sidebar__group_title}>{group.title}</div>}
              <ul className={styles.sidebar__nav}>
                {visibleItems.map((item) => {
                  const isActive = pathname === item.href;
                  const Icon = item.icon; // Достаем компонент иконки
                  
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className={`${styles.sidebar__link} ${isActive ? styles['sidebar__link--active'] : ''}`}
                        tabIndex={-1}
                      >
                        <Icon size={18} />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      
      <div className={styles.sidebar__footer}>
         <div className={styles.sidebar__user}>
            <div className={styles.sidebar__avatar}>А</div>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{MOCK_USER.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {role === 'owner' ? 'Владелец' : 'Флорист'}
              </div>
            </div>
         </div>
      </div>
    </aside>
  );
};