'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  AlertTriangle,
  Check,
  ClipboardList,
  Package,
  Pencil,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { flowerService, subscribeToFlowers } from '../lib/services/flowers';
import { inventoryService, subscribeToInventory } from '../lib/services/inventory';
import { historyService, subscribeToHistory } from '../lib/services/history';
import { requestService, subscribeToRequest } from '../lib/services/purchase-requests';
import { remindersService, subscribeToReminders } from '../lib/services/reminders';
import {
  subscribeToUserSettings,
  userSettingsService,
} from '../lib/services/user-settings';
import {
  DEFAULT_DASHBOARD_WIDGETS,
  DEFAULT_WIDGET_SIZES,
  getHiddenDashboardWidgets,
} from '../lib/utils/dashboard-widgets';
import { Widget } from '../components/ui/Widget/Widget';
import { Button } from '../components/ui/button';
import { DashboardWidgetGrid } from '../components/dashboard/DashboardWidgetGrid/DashboardWidgetGrid';
import { PlannedOrdersWidget } from '../components/dashboard/PlannedOrdersWidget/PlannedOrdersWidget';
import { RevenueComparisonWidget } from '../components/dashboard/RevenueComparisonWidget/RevenueComparisonWidget';
import {
  DashboardWidgetId,
  DashboardWidgetSize,
  Flower,
  OperationRecord,
  Reminder,
} from '../lib/types';
import { useUser } from '../providers/UserProvider';
import styles from './page.module.css';

const EMPTY_ARRAY: OperationRecord[] = [];
const EMPTY_FLOWERS: Flower[] = [];
const EMPTY_INVENTORY: Record<string, number> = {};
const EMPTY_REMINDERS: Reminder[] = [];

const getSaleCost = (record: OperationRecord): number => {
  return (record.items ?? []).reduce(
    (sum, item) => sum + (item.purchasePrice ?? 0) * item.quantity,
    0,
  );
};

export default function Home() {
  const { user, activeStore } = useUser();
  const userId = user?.id ?? '';
  const flowers = useSyncExternalStore(
    subscribeToFlowers,
    () => flowerService.getFlowers(),
    () => EMPTY_FLOWERS,
  );
  const inventory = useSyncExternalStore(
    subscribeToInventory,
    () => inventoryService.getInventory(),
    () => EMPTY_INVENTORY,
  );
  const history = useSyncExternalStore(
    subscribeToHistory,
    () => historyService.getHistory(),
    () => EMPTY_ARRAY,
  );
  const activeRequest = useSyncExternalStore(
    subscribeToRequest,
    () => requestService.getActiveRequest(),
    () => null,
  );
  const reminders = useSyncExternalStore(
    subscribeToReminders,
    () => remindersService.getReminders(),
    () => EMPTY_REMINDERS,
  );
  const widgets = useSyncExternalStore(
    subscribeToUserSettings,
    () => userSettingsService.getDashboardWidgets(userId),
    () => DEFAULT_DASHBOARD_WIDGETS,
  );
  const widgetSizes = useSyncExternalStore(
    subscribeToUserSettings,
    () => userSettingsService.getDashboardWidgetSizes(userId),
    () => DEFAULT_WIDGET_SIZES,
  );

  // Стейт для табов прибыли
  const [profitPeriod, setProfitPeriod] = useState<'day' | 'week' | 'month'>('day');
  const [isEditing, setIsEditing] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Продажи за сегодня
  const todaySales = useMemo(() => {
    return history
      .filter((record) => record.type === 'sale' && record.date.startsWith(todayStr))
      .reduce((sum, record) => sum + record.amount, 0);
  }, [history, todayStr]);

  // 2. Закупки за сегодня
  const todayPurchases = useMemo(() => {
    return history
      .filter((record) => record.type === 'purchase' && record.date.startsWith(todayStr))
      .reduce((sum, record) => sum + record.amount, 0);
  }, [history, todayStr]);

  // 3. Валовая прибыль (Выручка от продаж - Себестоимость проданных товаров)
  const profit = useMemo(() => {
    const now = new Date();
    const startDate = new Date();
    if (profitPeriod === 'day') startDate.setHours(0, 0, 0, 0);
    if (profitPeriod === 'week') startDate.setDate(now.getDate() - 7);
    if (profitPeriod === 'month') startDate.setDate(now.getDate() - 30);

    const salesRecords = history.filter(
      (record) => record.type === 'sale' && new Date(record.date) >= startDate,
    );

    return salesRecords.reduce((sum, sale) => {
      const revenue = (sale.items ?? []).reduce(
        (itemSum, item) => itemSum + item.price * item.quantity,
        0,
      );

      return sum + revenue - getSaleCost(sale);
    }, 0);
  }, [history, profitPeriod]);

  // 4. Список остатков (только те, где stock > 0)
  const stockList = useMemo(() => {
    return flowers
      .filter((flower) => (inventory[flower.id] || 0) > 0)
      .sort((a, b) => (inventory[b.id] || 0) - (inventory[a.id] || 0))
      .slice(0, 5);
  }, [flowers, inventory]);

  // 5. Популярные за сегодня
  const todayPopular = useMemo(() => {
    const salesToday = history.filter(
      (record) => record.type === 'sale' && record.date.startsWith(todayStr) && record.items,
    );
    const counts: Record<
      string,
      { name: string; count: number; image: string; details?: string }
    > = {};

    salesToday.forEach((sale) => {
      sale.items?.forEach((item) => {
        if (!counts[item.id]) {
          const flower = flowers.find((flowerItem) => flowerItem.id === item.id);
          counts[item.id] = {
            name: item.name,
            count: 0,
            image: flower?.image || 'https://via.placeholder.com/48?text=Букет',
            details: item.details,
          };
        }
        counts[item.id].count += item.quantity;
      });
    });

    return Object.values(counts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [history, flowers, todayStr]);

  // 6. Последние продажи
  const recentSales = useMemo(() => {
    return history.filter((record) => record.type === 'sale').slice(0, 10);
  }, [history]);

  const hiddenWidgets = useMemo(() => getHiddenDashboardWidgets(widgets), [widgets]);

  const handleMove = (fromIndex: number, toIndex: number) => {
    if (!userId) return;

    userSettingsService.moveDashboardWidget(userId, fromIndex, toIndex);
  };

  const handleRemove = (widgetId: DashboardWidgetId) => {
    if (!userId) return;

    userSettingsService.removeDashboardWidget(userId, widgetId);
  };

  const handleAdd = (widgetId: DashboardWidgetId) => {
    if (!userId) return;

    userSettingsService.addDashboardWidget(userId, widgetId);
  };

  const handleResize = (widgetId: DashboardWidgetId, size: DashboardWidgetSize) => {
    if (!userId) return;

    userSettingsService.setDashboardWidgetSize(userId, widgetId, size);
  };

  const renderWidget = (widgetId: DashboardWidgetId) => {
    switch (widgetId) {
      case 'sales-today':
        return (
          <Widget
            title="Продажи за сегодня"
            icon={<TrendingUp size={18} />}
            value={`${todaySales.toLocaleString('ru-RU')} ₽`}
            footer="Сумма всех продаж"
          />
        );
      case 'purchases-today':
        return (
          <Widget
            title="Закупки за сегодня"
            icon={<Package size={18} />}
            value={`${todayPurchases.toLocaleString('ru-RU')} ₽`}
            footer="Сумма всех закупок"
          />
        );
      case 'stock-list':
        return (
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--widget-padding, 20px)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '16px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.9rem',
                  color: 'var(--text-muted)',
                  fontWeight: 500,
                }}
              >
                <AlertTriangle size={18} /> Остатки на складе
              </div>
              <Link href="/stock" style={{ fontSize: '0.8rem', color: 'var(--primary)' }}>
                Все остатки
              </Link>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                maxHeight: 'var(--widget-list-max-height, 30vh)',
              }}
            >
              {stockList.map((flower) => (
                <div key={flower.id} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ position: 'relative', width: 24, height: 24 }}>
                    <Image
                      src={flower.image}
                      alt={flower.name}
                      fill
                      style={{ objectFit: 'cover', borderRadius: '4px' }}
                      unoptimized
                    />
                  </div>
                  <span
                    style={{
                      fontSize: '0.85rem',
                      flex: 1,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {flower.name}
                  </span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                    {inventory[flower.id] || 0} шт.
                  </span>
                </div>
              ))}
              {stockList.length === 0 && (
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Склад пуст
                </span>
              )}
            </div>
          </div>
        );
      case 'profit':
        return (
          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: 'var(--widget-padding, 20px)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.9rem',
                  color: 'var(--text-muted)',
                  fontWeight: 500,
                }}
              >
                <Receipt size={18} /> Прибыль
              </div>
              <div
                style={{
                  display: 'flex',
                  gap: '4px',
                  backgroundColor: 'var(--bg-main)',
                  padding: '2px',
                  borderRadius: 'var(--radius-md)',
                }}
              >
                {(['day', 'week', 'month'] as const).map((periodOption) => (
                  <button
                    key={periodOption}
                    onClick={() => setProfitPeriod(periodOption)}
                    style={{
                      padding: '4px 8px',
                      fontSize: '0.75rem',
                      borderRadius: '4px',
                      backgroundColor:
                        profitPeriod === periodOption ? 'var(--primary)' : 'transparent',
                      color:
                        profitPeriod === periodOption
                          ? 'var(--primary-text)'
                          : 'var(--text-muted)',
                      fontWeight: 500,
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {periodOption === 'day' ? 'День' : periodOption === 'week' ? 'Нед.' : 'Мес.'}
                  </button>
                ))}
              </div>
            </div>
            <div
              style={{
                fontSize: '1.8rem',
                fontWeight: 700,
                color: profit >= 0 ? 'var(--text-main)' : '#ef4444',
              }}
            >
              {profit.toLocaleString('ru-RU')} ₽
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 'auto' }}>
              Чистая прибыль (выручка - себестоимость)
            </div>
          </div>
        );
      case 'popular-today':
        return (
          <div className={styles['popular-section']}>
            <h2 className={styles['popular-section__title']}>
              <TrendingUp size={20} /> Популярные сегодня
            </h2>
            <div className={styles['popular-section__list-wrapper']}>
              <div className={styles['popular-list']}>
                {todayPopular.length > 0 ? (
                  todayPopular.map((item, idx) => (
                    <div
                      key={idx}
                      className={styles['popular-item']}
                      style={{ alignItems: 'flex-start' }}
                    >
                      <div
                        style={{
                          position: 'relative',
                          width: 48,
                          height: 48,
                          borderRadius: '8px',
                          overflow: 'hidden',
                          flexShrink: 0,
                        }}
                      >
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="48px"
                          style={{ objectFit: 'cover' }}
                          unoptimized
                        />
                      </div>
                      <div
                        className={styles['popular-item__info']}
                        style={{ flex: 1, minWidth: 0 }}
                      >
                        <div className={styles['popular-item__name']}>{item.name}</div>
                        <div className={styles['popular-item__stock']}>
                          Продано: {item.count} шт.
                        </div>
                        {item.details && (
                          <div
                            style={{
                              fontSize: '0.75rem',
                              color: 'var(--text-muted)',
                              marginTop: '4px',
                              whiteSpace: 'normal',
                              lineHeight: 1.2,
                            }}
                          >
                            {item.details}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className={styles['empty-state']}>Пока нет продаж за сегодня</div>
                )}
              </div>
            </div>
          </div>
        );
      case 'recent-sales':
        return (
          <div className={styles['popular-section']}>
            <h2 className={styles['popular-section__title']}>
              <Receipt size={20} /> Последние продажи
            </h2>
            <div className={styles['popular-section__list-wrapper']}>
              <div className={styles['popular-list']}>
                {recentSales.length > 0 ? (
                  recentSales.map((sale) => (
                    <Link
                      key={sale.id}
                      href={`/history/${sale.id}`}
                      className={`${styles['popular-item']} ${styles['popular-item--link']}`}
                      style={{
                        flexDirection: 'column',
                        alignItems: 'stretch',
                        gap: '8px',
                        padding: '16px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                          Чек #{sale.id.slice(0, 4)}
                        </span>
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: '1rem',
                            color: 'var(--primary)',
                          }}
                        >
                          {sale.amount.toLocaleString('ru-RU')} ₽
                        </span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {new Date(sale.date).toLocaleString('ru-RU', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {sale.employeeName ? ` · ${sale.employeeName}` : ''}
                      </div>
                      <div
                        style={{
                          fontSize: '0.85rem',
                          color: 'var(--text-main)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                          marginTop: '4px',
                        }}
                      >
                        {sale.items?.map((item) => (
                          <div
                            key={item.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span>
                                {item.name}{' '}
                                <span style={{ color: 'var(--text-muted)' }}>
                                  {item.quantity} шт.
                                </span>
                              </span>
                              {item.details && (
                                <span
                                  style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
                                >
                                  {item.details}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className={styles['empty-state']}>Нет недавних продаж</div>
                )}
              </div>
            </div>
          </div>
        );
      case 'planned-orders':
        return <PlannedOrdersWidget reminders={reminders} />;
      case 'revenue-comparison':
        return <RevenueComparisonWidget history={history} />;
      default:
        return null;
    }
  };

  return (
    <div
      className={`${styles.dashboard} ${isEditing ? styles['dashboard--editing'] : ''}`}
    >
      <div className={styles['dashboard__header']}>
        <div>
          <h1 className={styles.dashboard__greeting}>Добро пожаловать! 👋</h1>
          <p className={styles.dashboard__subtitle}>
            {activeStore
              ? `Вот краткий обзор магазина «${activeStore.name}» на сегодня.`
              : 'Вот краткий обзор вашего магазина на сегодня.'}
          </p>
        </div>
        <Button
          type="button"
          variant={isEditing ? 'default' : 'outline'}
          size="sm"
          onClick={() => setIsEditing((previous) => !previous)}
        >
          {isEditing ? <Check size={16} /> : <Pencil size={16} />}
          {isEditing ? 'Готово' : 'Изменить'}
        </Button>
      </div>

      {activeRequest && (
        <div className={styles['request-banner']}>
          <div className={styles['request-banner__info']}>
            <ClipboardList size={24} className={styles['request-banner__icon']} />
            <div className={styles['request-banner__text']}>
              <div className={styles['request-banner__title']}>Активная заявка на закупку</div>
              <div className={styles['request-banner__details']}>
                {activeRequest.items.length} позиций на сумму{' '}
                {activeRequest.totalAmount.toLocaleString('ru-RU')} ₽.
              </div>
            </div>
          </div>
          <Link href="/stock" className={styles['request-banner__link']}>
            Перейти к остаткам
          </Link>
        </div>
      )}

      <DashboardWidgetGrid
        widgets={widgets}
        sizes={widgetSizes}
        hiddenWidgets={hiddenWidgets}
        isEditing={isEditing}
        renderWidget={renderWidget}
        onMove={handleMove}
        onRemove={handleRemove}
        onResize={handleResize}
        onAdd={handleAdd}
        onDone={() => setIsEditing(false)}
      />
    </div>
  );
}
