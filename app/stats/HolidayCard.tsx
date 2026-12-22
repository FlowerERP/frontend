'use client';

import { useState } from 'react';
import { CalendarHeart } from 'lucide-react';
import {
  AreaChartComponent,
  type AreaConfig,
  type ChartConfig,
} from 'shadcn-chart';
import { EMBEDDED_CHART_CLASS } from '@/shared/constants/chart';
import { formatMoney } from '../../lib/utils/format';
import {
  HolidayComparisonPoint,
  HolidayConfig,
  HolidayYearSummary,
  calculateMetricDynamics,
  getPreviousYearSummary,
} from '../../lib/utils/holidays';
import { StatsMetrics } from '../../lib/utils/stats';
import styles from './page.module.css';

const EMPTY_METRICS: StatsMetrics = {
  revenue: 0,
  checks: 0,
  avgCheck: 0,
  purchaseCost: 0,
  purchaseCount: 0,
  profit: 0,
  operations: 0,
};

const formatAxisLabel = (value: string) => String(value);

const formatSignedMoney = (diff: number): string => {
  const rounded = Math.round(diff);
  if (rounded > 0) return `+${formatMoney(rounded)}`;
  if (rounded < 0) return `−${formatMoney(Math.abs(rounded))}`;

  return formatMoney(0);
};

const formatSignedCount = (diff: number): string => {
  if (diff > 0) return `+${diff} шт.`;
  if (diff < 0) return `−${Math.abs(diff)} шт.`;

  return '0 шт.';
};

const formatSignedPercent = (percent: number): string => {
  if (percent > 0) return `+${percent}%`;
  if (percent < 0) return `−${Math.abs(percent)}%`;

  return '0%';
};

const getDeltaTone = (diff: number, isExpense: boolean): string => {
  if (diff === 0) return 'neutral';

  const isGood = isExpense ? diff < 0 : diff > 0;

  return isGood ? 'positive' : 'negative';
};

interface HolidayMetricItem {
  id: string;
  label: string;
  value: string;
  current: number;
  previous: number;
  isExpense: boolean;
  formatDiff: (diff: number) => string;
}

interface HolidayCardProps {
  holiday: HolidayConfig;
  yearSummaries: HolidayYearSummary[];
  timeline: HolidayComparisonPoint[];
  chartConfig: ChartConfig;
  areas: AreaConfig[];
  hasChartData: boolean;
}

export const HolidayCard = ({
  holiday,
  yearSummaries,
  timeline,
  chartConfig,
  areas,
  hasChartData,
}: HolidayCardProps) => {
  const [selectedYear, setSelectedYear] = useState<number | null>(
    () => yearSummaries[0]?.year ?? null,
  );

  const selectedSummary =
    yearSummaries.find((summary) => summary.year === selectedYear) ?? yearSummaries[0] ?? null;
  const effectiveYear = selectedSummary?.year ?? null;
  const previousSummary =
    effectiveYear === null ? null : getPreviousYearSummary(yearSummaries, effectiveYear);
  const metrics = selectedSummary?.metrics ?? EMPTY_METRICS;
  const previousMetrics = previousSummary?.metrics;

  const metricItems: HolidayMetricItem[] = [
    {
      id: 'revenue',
      label: 'Выручка',
      value: formatMoney(metrics.revenue),
      current: metrics.revenue,
      previous: previousMetrics?.revenue ?? 0,
      isExpense: false,
      formatDiff: formatSignedMoney,
    },
    {
      id: 'avgCheck',
      label: 'Средний чек',
      value: formatMoney(Math.round(metrics.avgCheck)),
      current: metrics.avgCheck,
      previous: previousMetrics?.avgCheck ?? 0,
      isExpense: false,
      formatDiff: formatSignedMoney,
    },
    {
      id: 'checks',
      label: 'Количество чеков',
      value: `${metrics.checks} шт.`,
      current: metrics.checks,
      previous: previousMetrics?.checks ?? 0,
      isExpense: false,
      formatDiff: formatSignedCount,
    },
    {
      id: 'purchaseCost',
      label: 'Расходы на закупки',
      value: formatMoney(metrics.purchaseCost),
      current: metrics.purchaseCost,
      previous: previousMetrics?.purchaseCost ?? 0,
      isExpense: true,
      formatDiff: formatSignedMoney,
    },
  ];

  return (
    <div className={styles['chart-card']}>
      <div className={styles['holiday-card__head']}>
        <h2 className={styles['chart-title']}>
          <CalendarHeart size={20} /> {holiday.label}
        </h2>
        <span className={styles['holiday-period']}>{holiday.periodLabel}</span>
      </div>

      {yearSummaries.length > 0 && (
        <div
          className={styles['holiday-years']}
          role="tablist"
          aria-label={`Год для праздника ${holiday.label}`}
        >
          {yearSummaries.map((summary) => (
            <button
              key={summary.year}
              type="button"
              role="tab"
              aria-selected={summary.year === effectiveYear}
              className={`${styles['holiday-year']} ${
                summary.year === effectiveYear ? styles['holiday-year--active'] : ''
              }`}
              onClick={() => setSelectedYear(summary.year)}
            >
              {summary.year}
            </button>
          ))}
        </div>
      )}

      <div className={styles['holiday-metrics']}>
        {metricItems.map((metric) => {
          const dynamics =
            previousSummary && effectiveYear !== null
              ? calculateMetricDynamics(metric.current, metric.previous, previousSummary.year)
              : null;
          const percentText =
            dynamics && dynamics.percent !== null
              ? formatSignedPercent(dynamics.percent)
              : null;
          const diffText = dynamics ? metric.formatDiff(dynamics.diff) : '';
          const dynamicsText = [percentText, diffText].filter(Boolean).join(' · ');

          return (
            <div key={metric.id} className={styles['holiday-metric']}>
              <span className={styles['holiday-metric__label']}>{metric.label}</span>
              <strong className={styles['holiday-metric__value']}>{metric.value}</strong>
              {dynamics && (
                <span
                  className={`${styles['holiday-metric__delta']} ${
                    styles[`holiday-metric__delta--${getDeltaTone(dynamics.diff, metric.isExpense)}`]
                  }`}
                >
                  {dynamicsText} к {dynamics.previousYear}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className={styles['holiday-chart']}>
        <span className={styles['holiday-chart__caption']}>Продажи по годам, ₽</span>
        <div className={styles['chart-body']}>
          {hasChartData ? (
            <AreaChartComponent
              data={timeline}
              chartConfig={chartConfig}
              areas={areas}
              xAxisKey="date"
              xAxisFormatter={formatAxisLabel}
              yAxisConfig={{ hide: true }}
              variant="default"
              showLegend
              showDots
              margin={{ top: 8, right: 60, left: 60, bottom: 0 }}
              className={EMBEDDED_CHART_CLASS}
            />
          ) : (
            <div className={styles['empty-state']}>Нет продаж за праздничные периоды</div>
          )}
        </div>
      </div>
    </div>
  );
};
