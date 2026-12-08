import { Card } from '../../ui/Card/Card';
import { StatCardData } from '../../../lib/constants';
import styles from './StatCard.module.css';

export const StatCard = ({ data }: { data: StatCardData }) => {
  return (
    <Card className={styles['stat-card']}>
      <div className={styles['stat-card__header']}>
        <span className={styles['stat-card__title']}>{data.title}</span>
        <div className={`${styles['stat-card__badge']} ${styles[`stat-card__badge--${data.badgeType}`]}`}>
          {data.badgeType === 'positive' ? '↗' : '↘'} {data.badgeValue}
        </div>
      </div>

      <div className={styles['stat-card__value']}>
        {data.value}
      </div>

      <div className={styles['stat-card__footer']}>
        <div className={styles['stat-card__description']}>
          {data.description} <span style={{ opacity: 0.7 }}>{data.trendIcon}</span>
        </div>
        <div className={styles['stat-card__subtext']}>
          {data.subtext}
        </div>
      </div>
    </Card>
  );
};