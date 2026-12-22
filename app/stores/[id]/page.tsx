'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  BarChart3,
  MapPin,
  Package,
  Pencil,
  Receipt,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { StoreEditModal } from '../../../components/stores/StoreEditModal';
import {
  AreaChartComponent,
  type AreaConfig,
  type ChartConfig,
} from 'shadcn-chart';
import { StatBlock } from '../../../components/ui/StatBlock/StatBlock';
import { historyService, subscribeToHistory } from '../../../lib/services/history';
import { getUsersSnapshot, subscribeToUsers } from '../../../lib/services/auth';
import { OperationRecord, User } from '../../../lib/types';
import { formatDateTime, formatMoney } from '../../../lib/utils/format';
import {
  StatsPeriod,
  buildTimeline,
  calculateMetrics,
  filterHistoryByPeriod,
} from '../../../lib/utils/stats';
import { useUser } from '../../../providers/UserProvider';
import { EMBEDDED_CHART_CLASS } from '@/shared/constants/chart';

const EMPTY_HISTORY: OperationRecord[] = [];
const EMPTY_USERS: User[] = [];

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

const PERIOD_LABELS: { id: StatsPeriod; label: string }[] = [
  { id: 'day', label: 'День' },
  { id: 'week', label: 'Неделя' },
  { id: 'month', label: 'Месяц' },
  { id: 'year', label: 'Год' },
];

export default function StoreDetailPage() {
  const params = useParams<{ id: string }>();
  const storeId = Array.isArray(params?.id) ? params.id[0] : params?.id ?? '';
  const { stores, activeStoreId } = useUser();
  const [period, setPeriod] = useState<StatsPeriod>('month');
  const [isEditOpen, setIsEditOpen] = useState(false);

  const users = useSyncExternalStore(
    subscribeToUsers,
    () => getUsersSnapshot(),
    () => EMPTY_USERS,
  );
  const history = useSyncExternalStore(
    subscribeToHistory,
    () => historyService.getHistory(storeId),
    () => EMPTY_HISTORY,
  );

  const store = stores.find((item) => item.id === storeId);

  const filteredHistory = useMemo(
    () => filterHistoryByPeriod(history, period),
    [history, period],
  );
  const metrics = useMemo(() => calculateMetrics(filteredHistory), [filteredHistory]);
  const timeline = useMemo(
    () => buildTimeline(filteredHistory, period),
    [filteredHistory, period],
  );
  const employees = useMemo(() => {
    if (!store) return [];

    return users.filter(
      (user) =>
        user.role === 'florist' &&
        user.ownerId === store.ownerId &&
        (user.storeIds ?? []).includes(store.id),
    );
  }, [store, users]);
  const recentOperations = useMemo(
    () => [...history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 8),
    [history],
  );

  if (!store) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-10 text-center">
        <h1 className="text-xl font-semibold">Магазин недоступен</h1>
        <p className="text-sm text-muted-foreground">
          Магазин не найден или у вас нет к нему доступа.
        </p>
        <Link href="/stores" className="text-sm font-medium text-primary underline">
          Вернуться к списку магазинов
        </Link>
      </div>
    );
  }

  const isActive = store.id === activeStoreId;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href="/stores"
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> К списку магазинов
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-xl font-semibold sm:text-2xl">
              <BarChart3 className="size-6 shrink-0" /> <span className="min-w-0 break-words">{store.name}</span>
              {isActive && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                  Активный
                </span>
              )}
            </h1>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="size-4" /> {store.address || 'Адрес не указан'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setIsEditOpen(true)}>
              <Pencil /> Редактировать
            </Button>
            <div className="inline-flex items-center rounded-lg bg-muted p-0.5">
            {PERIOD_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  period === item.id
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground'
                }`}
                onClick={() => setPeriod(item.id)}
              >
                {item.label}
              </button>
            ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatBlock title="Выручка" value={formatMoney(metrics.revenue)} />
        <StatBlock title="Прибыль" value={formatMoney(metrics.profit)} />
        <StatBlock title="Закупки" value={formatMoney(metrics.purchaseCost)} />
        <StatBlock title="Операций" value={`${metrics.operations} шт.`} />
      </div>

      <div className="rounded-lg border bg-card p-4 sm:p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
          <TrendingUp className="size-5" /> Финансовая динамика
        </h2>
        <div className="h-64">
          <AreaChartComponent
            data={timeline}
            chartConfig={financeConfig}
            areas={financeAreas}
            xAxisKey="date"
            xAxisFormatter={(value) => String(value)}
            yAxisConfig={{ hide: true }}
            variant="gradient"
            showLegend
            margin={{ top: 8, right: 12, left: 12, bottom: 0 }}
            className={EMBEDDED_CHART_CLASS}
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border bg-card p-4 sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
            <Users className="size-5" /> Сотрудники магазина
          </h2>
          {employees.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              На этот магазин пока не назначены сотрудники.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {employees.map((employee) => (
                <li
                  key={employee.id}
                  className="flex items-center justify-between gap-3 rounded-md border px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                      {employee.firstName} {employee.lastName}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {employee.email || employee.phone || '—'}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                    Флорист
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-lg border bg-card p-4 sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
            <Receipt className="size-5" /> Последние операции
          </h2>
          {recentOperations.length === 0 ? (
            <p className="text-sm text-muted-foreground">Операций пока нет.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {recentOperations.map((record) => (
                <li key={record.id} className="flex items-center gap-3 py-2 text-sm">
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                      record.type === 'sale'
                        ? 'bg-emerald-500/10 text-emerald-600'
                        : 'bg-amber-500/10 text-amber-600'
                    }`}
                  >
                    {record.type === 'sale' ? (
                      <TrendingUp className="size-4" />
                    ) : (
                      <Package className="size-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">
                      {record.type === 'sale' ? 'Продажа' : record.type === 'purchase' ? 'Закупка' : 'Списание'}
                      {record.employeeName ? ` · ${record.employeeName}` : ''}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(record.date)}
                    </div>
                  </div>
                  <span className="shrink-0 font-semibold">{formatMoney(record.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {isEditOpen && (
        <StoreEditModal key={store.id} store={store} onClose={() => setIsEditOpen(false)} />
      )}
    </div>
  );
}
