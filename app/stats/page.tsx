'use client';

import { useState, useMemo, useSyncExternalStore } from 'react';
import {
  BarChart3,
  CalendarHeart,
  Store as StoreIcon,
  TrendingUp,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import {
  AreaChartComponent,
  BarChartComponent,
  type AreaConfig,
  type ChartConfig,
} from 'shadcn-chart';
import { historyService, subscribeToHistory } from '../../lib/services/history';
import { BOUQUET_TYPE_ID } from '../../lib/services/types';
import { OperationRecord } from '../../lib/types';
import { StatBlock } from '../../components/ui/StatBlock/StatBlock';
import { EMBEDDED_CHART_CLASS } from '@/shared/constants/chart';
import {
  StatsPeriod,
  TimelinePoint,
  buildTimeline,
  calculateEmployeeBreakdown,
  calculateMetrics,
  calculateStoreBreakdown,
  filterHistoryByPeriod,
} from '../../lib/utils/stats';
import {
  HOLIDAYS,
  buildHolidayComparison,
  buildHolidayYearSummaries,
  getHolidayYearKey,
} from '../../lib/utils/holidays';
import { formatMoney } from '../../lib/utils/format';
import { useUser } from '../../providers/UserProvider';
import { HolidayCard } from './HolidayCard';
import styles from './page.module.css';

const EMPTY_ARRAY: OperationRecord[] = [];

const financeConfig = {
  sales: { label: 'Продажи, ₽', color: 'var(--chart-1)' },
  purchases: { label: 'Закупки, ₽', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const financeAreas: AreaConfig[] = [
  {
    dataKey: 'sales',
    fill: 'url(#fillsales)',
    stroke: 'var(--chart-1)',
    type: 'natural',
    fillOpacity: 1,
  },
  {
    dataKey: 'purchases',
    fill: 'url(#fillpurchases)',
    stroke: 'var(--chart-2)',
    type: 'natural',
    fillOpacity: 1,
  },
];

const flowersConfig = {
  count: { label: 'Продано, шт', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const bouquetsConfig = {
  count: { label: 'Продано, шт', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const MAX_CATEGORY_LABEL_LENGTH = 12;

const formatAxisLabel = (value: string) => String(value);

// Пакет рисует подписи категорий в узкой оси (60px), поэтому длинные названия
// аккуратно сокращаем, чтобы они не наезжали на соседние строки и край карточки.
const formatCategoryLabel = (value: string) => {
  const text = String(value);

  if (text.length <= MAX_CATEGORY_LABEL_LENGTH) return text;

  const trimmed = text.slice(0, MAX_CATEGORY_LABEL_LENGTH - 1).trimEnd();

  return `${trimmed}…`;
};

const PERIOD_LABELS: { id: StatsPeriod; label: string }[] = [
  { id: 'day', label: 'День' },
  { id: 'week', label: 'Неделя' },
  { id: 'month', label: 'Месяц' },
  { id: 'year', label: 'Год' },
];

type StatsSection = 'general' | 'holidays' | 'stores';

interface StatsOverviewProps {
  history: OperationRecord[];
  timeline: TimelinePoint[];
}

const HOLIDAY_YEAR_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

const StatsOverview = ({ history, timeline }: StatsOverviewProps) => {
  const metrics = useMemo(() => calculateMetrics(history), [history]);

  const employeeBreakdown = useMemo(
    () => calculateEmployeeBreakdown(history),
    [history],
  );

  const topFlowers = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};

    history
      .filter((record) => record.type === 'sale' && record.items)
      .forEach((sale) => {
        sale.items?.forEach((item) => {
          if (item.typeId !== BOUQUET_TYPE_ID) {
            if (!counts[item.id]) counts[item.id] = { name: item.name, count: 0 };
            counts[item.id].count += item.quantity;
          }
        });
      });

    return Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [history]);

  const topBouquets = useMemo(() => {
    const counts: Record<string, { name: string; count: number }> = {};

    history
      .filter((record) => record.type === 'sale' && record.items)
      .forEach((sale) => {
        sale.items?.forEach((item) => {
          if (item.typeId === BOUQUET_TYPE_ID || item.details?.includes('Букет')) {
            if (!counts[item.id]) counts[item.id] = { name: item.name, count: 0 };
            counts[item.id].count += item.quantity;
          }
        });
      });

    return Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [history]);

  return (
    <>
      <div className={styles['stats-grid']}>
        <StatBlock title="Выручка" value={formatMoney(metrics.revenue)} />
        <StatBlock title="Средний чек" value={formatMoney(Math.round(metrics.avgCheck))} />
        <StatBlock title="Количество чеков" value={`${metrics.checks} шт.`} />
        <StatBlock title="Расходы на закупки" value={formatMoney(metrics.purchaseCost)} />
      </div>

      <div className={styles['chart-card']}>
        <h2 className={styles['chart-title']}>
          <TrendingUp size={20} /> Финансовая динамика
        </h2>
        <div className={styles['chart-body']}>
          <AreaChartComponent
            data={timeline}
            chartConfig={financeConfig}
            areas={financeAreas}
            xAxisKey="date"
            xAxisFormatter={formatAxisLabel}
            yAxisConfig={{ hide: true }}
            variant="gradient"
            showLegend
            margin={{ top: 8, right: 12, left: 12, bottom: 0 }}
            className={EMBEDDED_CHART_CLASS}
          />
        </div>
      </div>

      <div className={styles['charts-grid']}>
        <div className={styles['chart-card']}>
          <h2 className={styles['chart-title']}>
            <ShoppingCart size={20} /> Самые продаваемые цветы
          </h2>
          <div className={`${styles['chart-body']} ${styles['chart-body--bars']}`}>
            <BarChartComponent
              data={topFlowers}
              chartConfig={flowersConfig}
              layout="vertical"
              xAxisKey="name"
              xAxisFormatter={formatCategoryLabel}
              yAxisConfig={{ dataKey: 'name', hide: true }}
              showLegend={false}
              margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
              className={EMBEDDED_CHART_CLASS}
            />
          </div>
        </div>

        <div className={styles['chart-card']}>
          <h2 className={styles['chart-title']}>
            <Package size={20} /> Продажи букетов
          </h2>
          <div className={`${styles['chart-body']} ${styles['chart-body--bars']}`}>
            {topBouquets.length > 0 ? (
              <BarChartComponent
                data={topBouquets}
                chartConfig={bouquetsConfig}
                layout="vertical"
                xAxisKey="name"
                xAxisFormatter={formatCategoryLabel}
                yAxisConfig={{ dataKey: 'name', hide: true }}
                showLegend={false}
                margin={{ top: 0, right: 12, left: 0, bottom: 0 }}
                className={EMBEDDED_CHART_CLASS}
              />
            ) : (
              <div className={styles['empty-state']}>
                Нет данных о продажах букетов за этот период
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={styles['chart-card']}>
        <h2 className={styles['chart-title']}>
          <Users size={20} /> Показатели по сотрудникам
        </h2>
        {employeeBreakdown.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            За выбранный период операций нет.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '8px 12px' }}>Сотрудник</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Продажи</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Закупки</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Прибыль</th>
                  <th style={{ padding: '8px 12px', textAlign: 'right' }}>Операций</th>
                </tr>
              </thead>
              <tbody>
                {employeeBreakdown.map((row) => (
                  <tr
                    key={row.employeeId}
                    style={{ borderTop: '1px solid var(--border-color)' }}
                  >
                    <td style={{ padding: '8px 12px', fontWeight: 500 }}>{row.employeeName}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                      {formatMoney(row.sales)}
                    </td>
                    <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                      {formatMoney(row.purchases)}
                    </td>
                    <td
                      style={{
                        padding: '8px 12px',
                        textAlign: 'right',
                        color: row.profit < 0 ? '#ef4444' : 'var(--badge-positive-text)',
                      }}
                    >
                      {formatMoney(row.profit)}
                    </td>
                    <td style={{ padding: '8px 12px', textAlign: 'right' }}>{row.operations}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr
                  style={{
                    borderTop: '1px solid var(--border-color)',
                    fontWeight: 600,
                  }}
                >
                  <td style={{ padding: '8px 12px' }}>Итого</td>
                  <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                    {formatMoney(metrics.revenue)}
                  </td>
                  <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                    {formatMoney(metrics.purchaseCost)}
                  </td>
                  <td style={{ padding: '8px 12px', textAlign: 'right' }}>
                    {formatMoney(metrics.profit)}
                  </td>
                  <td style={{ padding: '8px 12px', textAlign: 'right' }}>{metrics.operations}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </>
  );
};

export default function StatsPage() {
  const { stores, activeStoreId } = useUser();
  const history = useSyncExternalStore(
    subscribeToHistory,
    () => historyService.getHistory(),
    () => EMPTY_ARRAY,
  );

  const [section, setSection] = useState<StatsSection>('general');
  const [period, setPeriod] = useState<StatsPeriod>('month');

  const hasMultipleStores = stores.length > 1;
  const activeSection: StatsSection =
    section === 'stores' && !hasMultipleStores ? 'general' : section;

  const sectionItems: { id: StatsSection; label: string }[] = [
    { id: 'general', label: 'Общая статистика' },
    { id: 'holidays', label: 'Праздники' },
    ...(hasMultipleStores ? [{ id: 'stores' as StatsSection, label: 'Магазины' }] : []),
  ];

  const filteredHistory = useMemo(
    () => filterHistoryByPeriod(history, period),
    [history, period],
  );

  const timelineData = useMemo(
    () => buildTimeline(filteredHistory, period),
    [filteredHistory, period],
  );

  const holidayBlocks = useMemo(
    () =>
      HOLIDAYS.map((holiday) => {
        const yearSummaries = buildHolidayYearSummaries(history, holiday.id);
        const comparison = buildHolidayComparison(history, holiday.id);
        const chartConfig: ChartConfig = {};
        const areas: AreaConfig[] = comparison.years.map((year, index) => {
          const key = getHolidayYearKey(year);
          const color = HOLIDAY_YEAR_COLORS[index % HOLIDAY_YEAR_COLORS.length];

          chartConfig[key] = { label: String(year), color };

          return {
            dataKey: key,
            fill: color,
            stroke: color,
            type: 'natural',
            fillOpacity: 0.08,
          };
        });

        return {
          holiday,
          yearSummaries,
          hasChartData: comparison.years.length > 0,
          timeline: comparison.data,
          chartConfig,
          areas,
        };
      }),
    [history],
  );

  const storeBreakdown = useMemo(() => {
    return calculateStoreBreakdown(stores, activeStoreId, (storeId) => {
      return storeId === activeStoreId ? history : historyService.getHistory(storeId);
    });
  }, [stores, activeStoreId, history]);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          <BarChart3 size={24} /> Статистика
        </h1>

        {activeSection === 'general' && (
          <div className={styles['period-selector']}>
            {PERIOD_LABELS.map((item) => (
              <button
                key={item.id}
                className={`${styles['period-btn']} ${
                  period === item.id ? styles['period-btn--active'] : ''
                }`}
                onClick={() => setPeriod(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={styles['section-tabs']} role="tablist" aria-label="Разделы статистики">
        {sectionItems.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={activeSection === item.id}
            className={`${styles['section-tab']} ${
              activeSection === item.id ? styles['section-tab--active'] : ''
            }`}
            onClick={() => setSection(item.id)}
          >
            {item.id === 'holidays' && <CalendarHeart size={16} />}
            {item.id === 'stores' && <StoreIcon size={16} />}
            {item.label}
          </button>
        ))}
      </div>

      {activeSection === 'general' && (
        <StatsOverview history={filteredHistory} timeline={timelineData} />
      )}

      {activeSection === 'holidays' && (
        <>
          <p className={styles['stores-hint']}>
            Статистика по праздничным периодам за все годы.
          </p>
          <div className={styles['holiday-grid']}>
            {holidayBlocks.map((block) => (
              <HolidayCard
                key={block.holiday.id}
                holiday={block.holiday}
                yearSummaries={block.yearSummaries}
                timeline={block.timeline}
                chartConfig={block.chartConfig}
                areas={block.areas}
                hasChartData={block.hasChartData}
              />
            ))}
          </div>
        </>
      )}

      {activeSection === 'stores' && (
        <>
          <p className={styles['stores-hint']}>
            Сравнение показателей всех магазинов за всё время.
          </p>
          <div className={styles['store-grid']}>
            {storeBreakdown.map((row) => (
              <div
                key={row.storeId}
                className={`${styles['store-card']} ${
                  row.isActive ? styles['store-card--active'] : ''
                }`}
              >
                <div className={styles['store-card__head']}>
                  <h2 className={styles['store-card__name']}>
                    <StoreIcon size={18} /> {row.storeName}
                  </h2>
                  {row.isActive && (
                    <span className={styles['store-card__badge']}>Активный</span>
                  )}
                </div>
                {row.storeAddress && (
                  <p className={styles['store-card__address']}>{row.storeAddress}</p>
                )}
                <dl className={styles['store-card__metrics']}>
                  <div className={styles['store-card__metric']}>
                    <dt>Выручка</dt>
                    <dd>{formatMoney(row.revenue)}</dd>
                  </div>
                  <div className={styles['store-card__metric']}>
                    <dt>Прибыль</dt>
                    <dd
                      className={
                        row.profit < 0 ? styles['store-card__value--negative'] : undefined
                      }
                    >
                      {formatMoney(row.profit)}
                    </dd>
                  </div>
                  <div className={styles['store-card__metric']}>
                    <dt>Средний чек</dt>
                    <dd>{formatMoney(Math.round(row.avgCheck))}</dd>
                  </div>
                  <div className={styles['store-card__metric']}>
                    <dt>Количество чеков</dt>
                    <dd>{row.checks} шт.</dd>
                  </div>
                  <div className={styles['store-card__metric']}>
                    <dt>Расходы на закупки</dt>
                    <dd>{formatMoney(row.purchaseCost)}</dd>
                  </div>
                  <div className={styles['store-card__metric']}>
                    <dt>Операций</dt>
                    <dd>{row.operations}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
