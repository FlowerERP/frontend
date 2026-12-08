import styles from './Widget.module.css';

interface WidgetProps {
  title: string;
  icon: React.ReactNode;
  value: string | number;
  footer?: React.ReactNode;
}

export const Widget = ({ title, icon, value, footer }: WidgetProps) => {
  return (
    <div className={styles.widget}>
      <div className={styles.widget__header}>
        <div className={styles.widget__title}>
          {icon} {title}
        </div>
      </div>
      <div className={styles.widget__value}>{value}</div>
      {footer && <div className={styles.widget__footer}>{footer}</div>}
    </div>
  );
};