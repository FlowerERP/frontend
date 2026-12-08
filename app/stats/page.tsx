'use client';

import { useState, useMemo, useSyncExternalStore } from 'react';
import { BarChart3, TrendingUp, Receipt, Package, ShoppingCart } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { historyService, subscribeToHistory } from '../../lib/services/history';
import { StatBlock } from '../../components/ui/StatBlock/StatBlock';
import styles from './page.module.css';

const EMPTY_ARRAY: any[] = [];

type Period = 'day' | 'week' | 'month' | 'year';

export default function StatsPage() {
  const history = useSyncExternalStore(subscribeToHistory, () => historyService.getHistory(), () => EMPTY_ARRAY);
  const flowers = useSyncExternalStore(subscribeToFlowers, () => flowerService.getFlowers(), () => EMPTY_ARRAY);

  const [period, setPeriod] = useState<Period>('month');

  // Фильтрация по периоду
  const filteredHistory = useMemo(() => {
    const now = new Date();
    const startDate = new Date();

    if (period === 'day') startDate.setHours(0, 0, 0, 0);
    if (period === 'week') startDate.setDate(now.getDate() - 7);
    if (period === 'month') startDate.setMonth(now.getMonth() - 1);
    if (period === 'year') startDate.setFullYear(now.getFullYear() - 1);

    return history.filter((r: any) => new Date(r.date) >= startDate);
  }, [history, period]);

  // 1. Подсчет основных метрик
  const metrics = useMemo(() => {
    let salesRevenue = 0;
    let salesCount = 0;
    let purchaseCost = 0;
    let purchaseCount = 0;

    filteredHistory.forEach((r: any) => {
      if (r.type === 'sale') {
        salesRevenue += r.amount;
        salesCount += 1;
      }
      if (r.type === 'purchase') {
        purchaseCost += r.amount;
        purchaseCount += 1;
      }
    });

    return {
      revenue: salesRevenue,
      checks: salesCount,
      avgCheck: salesCount > 0 ? salesRevenue / salesCount : 0,
      purchaseCost,
      purchaseCount
    };
  }, [filteredHistory]);

  // 2. Данные для графика динамики (Выручка vs Закупки)
  const timelineData = useMemo(() => {
    const grouped: Record<string, { date: string; sales: number; purchases: number }> = {};

    // Заполняем нулями нужные дни/месяцы (для красоты графика)
    // Для простоты просто сгруппируем то, что есть
    filteredHistory.forEach((r: any) => {
      const d = new Date(r.date);
      let key = '';
      if (period === 'year') key = d.toLocaleDateString('ru-RU', { month: 'short', year: 'numeric' });
      else key = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });

      if (!grouped[key]) grouped[key] = { date: key, sales: 0, purchases: 0 };

      if (r.type === 'sale') grouped[key].sales += r.amount;
      if (r.type === 'purchase') grouped[key].purchases += r.amount;
    });

    return Object.values(grouped).reverse(); // Сортируем по дате (в истории новые сверху)
  }, [filteredHistory, period]);

  // 3. Данные для графика популярности цветов (Топ-10)
  const topFlowers = useMemo(() => {
    const counts: Record<string, { name: string, count: number }> = {};

    filteredHistory.filter((r: any) => r.type === 'sale' && r.items).forEach((sale: any) => {
      sale.items.forEach((item: any) => {
        // Если это цветок (не букет)
        if (item.typeId !== 't-bouquet') {
          if (!counts[item.id]) counts[item.id] = { name: item.name, count: 0 };
          counts[item.id].count += item.quantity;
        }
      });
    });

    return Object.values(counts)
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);
  }, [filteredHistory]);

  // 4. Данные для графика букетов
  const topBouquets = useMemo(() => {
    const counts: Record<string, { name: string, count: number }> = {};

    filteredHistory.filter((r: any) => r.type === 'sale' && r.items).forEach((sale: any) => {
      sale.items.forEach((item: any) => {
        if (item.typeId === 't-bouquet' || item.details?.includes('Букет')) {
          if (!counts[item.id]) counts[item.id] = { name: item.name, count: 0 };
          counts[item.id].count += item.quantity;
        }
      });
    });

    return Object.values(counts)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
  }, [filteredHistory]);

  return (
      <div className={styles.page}>
        <div className={styles.header}>
          <h1 className={styles.title}><BarChart3 size={24} /> Статистика</h1>

          <div className={styles['period-selector']}>
            {(['day', 'week', 'month', 'year'] as Period[]).map((p) => (
                <button
                    key={p}
                    className={`${styles['period-btn']} ${period === p ? styles['period-btn--active'] : ''}`}
                    onClick={() => setPeriod(p)}
                >
                  {p === 'day' ? 'День' : p === 'week' ? 'Неделя' : p === 'month' ? 'Месяц' : 'Год'}
                </button>
            ))}
          </div>
        </div>

        {/* Карточки метрик */}
        <div className={styles['stats-grid']}>
          <StatBlock title="Выручка" value={`${metrics.revenue.toLocaleString('ru-RU')} ₽`} />
          <StatBlock title="Средний чек" value={`${Math.round(metrics.avgCheck).toLocaleString('ru-RU')} ₽`} />
          <StatBlock title="Количество чеков" value={`${metrics.checks} шт.`} />
          <StatBlock title="Расходы на закупки" value={`${metrics.purchaseCost.toLocaleString('ru-RU')} ₽`} />
        </div>

        {/* График динамики */}
        <div className={styles['chart-card']}>
          <h2 className={styles['chart-title']}><TrendingUp size={20} /> Финансовая динамика</h2>
          <div className={styles['chart-body']}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                <YAxis hide />
                <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      color: 'var(--text-main)' // <--- Добавили цвет текста
                    }}
                    itemStyle={{ color: 'var(--text-main)' }} // <--- Добавили цвет элементов
                    formatter={(value: number) => `${value.toLocaleString('ru-RU')} ₽`}
                />
                <Legend />
                <Area type="monotone" dataKey="sales" name="Продажи" stroke="var(--primary)" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                <Area type="monotone" dataKey="purchases" name="Закупки" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorPurchases)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Графики популярности */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>

          {/* Топ цветов */}
          <div className={styles['chart-card']}>
            <h2 className={styles['chart-title']}><ShoppingCart size={20} /> Самые продаваемые цветы</h2>
            <div className={styles['chart-body']}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topFlowers} layout="vertical" margin={{ top: 0, right: 0, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={120} tick={{ fontSize: 12, fill: 'var(--text-main)' }} />
                  <Tooltip
                      cursor={{ fill: 'var(--bg-main)' }}
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-color)',
                        borderRadius: 'var(--radius-md)',
                        color: 'var(--text-main)' // <--- Добавили цвет текста
                      }}
                      itemStyle={{ color: 'var(--text-main)' }} // <--- Добавили цвет элементов
                  />
                  <Bar dataKey="count" name="Продано (шт)" fill="var(--primary)" radius={[0, 4, 4, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Букеты */}
          <div className={styles['chart-card']}>
            <h2 className={styles['chart-title']}><Package size={20} /> Продажи букетов</h2>
            <div className={styles['chart-body']}>
              {topBouquets.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topBouquets} layout="vertical" margin={{ top: 0, right: 0, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" horizontal={false} />
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={120} tick={{ fontSize: 12, fill: 'var(--text-main)' }} />
                      <Tooltip
                          cursor={{ fill: 'var(--bg-main)' }}
                          contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-color)', borderRadius: 'var(--radius-md)' }}
                      />
                      <Bar dataKey="count" name="Продано (шт)" fill="#d4a373" radius={[0, 4, 4, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
              ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                    Нет данных о продажах букетов за этот период
                  </div>
              )}
            </div>
          </div>

        </div>

      </div>
  );
}