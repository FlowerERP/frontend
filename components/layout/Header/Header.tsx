'use client';

import styles from './Header.module.css';
import { useScrollDirection } from '../../../lib/hooks/useScrollDirection';
import { ThemeSwitcher } from '../../ui/ThemeSwitcher/ThemeSwitcher';
import { UserMenu } from '../../ui/UserMenu/UserMenu';

export const Header = () => {
  const { isScrollingDown } = useScrollDirection();

  return (
    <header className={`${styles.header} ${isScrollingDown ? styles['header--hidden'] : ''}`}>
      <div className={styles.header__actions}>
        <ThemeSwitcher />
        <UserMenu />
      </div>
    </header>
  );
};