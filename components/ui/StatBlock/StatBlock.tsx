import styles from './StatBlock.module.css';

interface StatBlockProps {
  title: string;
  value: string | number;
  trend?: number; // Процент изменения (например, +12.5)
  isPositive?: boolean;
}

export const StatBlock = ({ title, value, trend, isPositive }: StatBlockProps) => {
  return (
    <div className={styles.block}>
      <div className={styles.block__title}>{title}</div>
      <div className={styles.block__value}>{value}</div>
      {trend !== undefined && (
        <div className={`${styles.block__trend} ${isPositive ? styles['block__trend--positive'] : styles['block__trend--negative']}`}>
          {isPositive ? '↗' : '↘'} {trend}%
        </div>
      )}
    </div>
  );
};