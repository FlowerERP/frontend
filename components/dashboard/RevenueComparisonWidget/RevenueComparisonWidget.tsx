'use client';

import { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { OperationRecord } from '../../../lib/types';
import {
  RevenueComparisonPeriod,
  calculateRevenueComparison,
} from '../../../lib/utils/dashboard-widgets';
import { formatMoney } from '../../../lib/utils/format';
import { cn } from '@/lib/utils';
import styles from './RevenueComparisonWidget.module.css';

const PERIOD_OPTIONS: { id: RevenueComparisonPeriod; label: string }[] = [
  { id: 'day', label: 'День' },
  { id: 'week', label: 'Нед.' },
  { id: 'month', label: 'Мес.' },
];

const PERIOD_CAPTIONS: Record<RevenueComparisonPeriod, string> = {
  day: 'сегодня',
  week: 'за последние 7 дней',
  month: 'за последние 30 дней',
};

const formatSignedMoney = (value: number): string => {
  if (value === 0) return formatMoney(0);

  const sign = value > 0 ? '+' : '−';

  return `${sign}${formatMoney(Math.abs(value))}`;
};

const formatPercent = (value: number | null): string => {
  if (value === null) return '—';

  const sign = value > 0 ? '+' : value < 0 ? '−' : '';

  return `${sign}${Math.abs(value).toFixed(1)}%`;
};

interface RevenueComparisonWidgetProps {
  history: OperationRecord[];
}

export const RevenueComparisonWidget = ({ history }: RevenueComparisonWidgetProps) => {
  const [period, setPeriod] = useState<RevenueComparisonPeriod>('day');
  const comparison = useMemo(
    () => calculateRevenueComparison(history, period),
    [history, period],
  );
  const isPositive = comparison.delta >= 0;

  return (
    <section className={styles.card}>
      <header className={styles.card__header}>
        <h2 className={styles.card__title}>
          <TrendingUp size={18} /> Сравнение выручки
        </h2>
        <div className={styles.tabs}>
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={cn(styles.tab, period === option.id && styles['tab--active'])}
              onClick={() => setPeriod(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </header>

      <div className={styles.value}>{formatMoney(comparison.current)}</div>
      <div className={styles.caption}>Выручка {PERIOD_CAPTIONS[period]}</div>

      <div className={styles.compare}>
        <div className={styles['compare__row']}>
          <span className={styles['compare__label']}>Тот же период год назад</span>
          <span className={styles['compare__value']}>{formatMoney(comparison.lastYear)}</span>
        </div>
        <div className={styles['compare__row']}>
          <span className={styles['compare__label']}>Изменение</span>
          <span
            className={cn(
              styles['compare__delta'],
              isPositive ? styles['compare__delta--positive'] : styles['compare__delta--negative'],
            )}
          >
            {formatSignedMoney(comparison.delta)} ({formatPercent(comparison.percent)})
          </span>
        </div>
      </div>
    </section>
  );
};
