import { Flower2 } from 'lucide-react';
import styles from './AuthLayout.module.css';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const AuthLayout = ({ title, subtitle, children }: AuthLayoutProps) => {
  return (
    <div className={styles.page}>
      <div className={styles.page__glow} aria-hidden="true" />
      <div className={styles.card}>
        <div className={styles.brand}>
          <span className={styles.brand__icon}>
            <Flower2 size={20} />
          </span>
          <div className={styles.brand__text}>
            <span className={styles.brand__name}>Flower Shop</span>
            <span className={styles.brand__caption}>Управление цветочными магазинами</span>
          </div>
        </div>
        <div className={styles.heading}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
};
