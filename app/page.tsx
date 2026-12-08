'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ShoppingCart, Package, TrendingUp, AlertTriangle, ClipboardList, Receipt } from 'lucide-react';
import { flowerService, subscribeToFlowers } from '../lib/services/flowers';
import { inventoryService, subscribeToInventory } from '../lib/services/inventory';
import { historyService, subscribeToHistory } from '../lib/services/history';
import { requestService, subscribeToRequest } from '../lib/services/purchase-requests';
import { Widget } from '../components/ui/Widget/Widget';
import styles from './page.module.css';

const EMPTY_ARRAY: any[] = [];
const EMPTY_INVENTORY = {};

export default function Home() {
    const flowers = useSyncExternalStore(subscribeToFlowers, () => flowerService.getFlowers(), () => EMPTY_ARRAY);
    const inventory = useSyncExternalStore(subscribeToInventory, () => inventoryService.getInventory(), () => EMPTY_INVENTORY);
    const history = useSyncExternalStore(subscribeToHistory, () => historyService.getHistory(), () => EMPTY_ARRAY);
    const activeRequest = useSyncExternalStore(subscribeToRequest, () => requestService.getActiveRequest(), () => null);

    // Стейт для табов прибыли
    const [profitPeriod, setProfitPeriod] = useState<'day' | 'week' | 'month'>('day');

    const todayStr = new Date().toISOString().split('T')[0];

    // 1. Продажи за сегодня
    const todaySales = useMemo(() => {
        return history
            .filter((h: any) => h.type === 'sale' && h.date.startsWith(todayStr))
            .reduce((sum: number, h: any) => sum + h.amount, 0);
    }, [history, todayStr]);

    // 2. Закупки за сегодня
    const todayPurchases = useMemo(() => {
        return history
            .filter((h: any) => h.type === 'purchase' && h.date.startsWith(todayStr))
            .reduce((sum: number, h: any) => sum + h.amount, 0);
    }, [history, todayStr]);

    // 3. Валовая прибыль (Выручка от продаж - Себестоимость проданных товаров)
    const profit = useMemo(() => {
        const now = new Date();
        const startDate = new Date();
        if (profitPeriod === 'day') startDate.setHours(0, 0, 0, 0);
        if (profitPeriod === 'week') startDate.setDate(now.getDate() - 7);
        if (profitPeriod === 'month') startDate.setDate(now.getDate() - 30);

        const salesRecords = history.filter((h: any) => h.type === 'sale' && new Date(h.date) >= startDate);

        let totalRevenue = 0;
        let totalCost = 0;

        salesRecords.forEach((sale: any) => {
            sale.items?.forEach((item: any) => {
                totalRevenue += item.price * item.quantity;
                totalCost += (item.purchasePrice || 0) * item.quantity;
            });
        });

        return totalRevenue - totalCost;
    }, [history, profitPeriod]);

    // 4. Список остатков (только те, где stock > 0)
    const stockList = useMemo(() => {
        return flowers
            .filter((f: any) => (inventory[f.id] || 0) > 0)
            .sort((a: any, b: any) => (inventory[b.id] || 0) - (inventory[a.id] || 0))
            .slice(0, 5);
    }, [flowers, inventory]);

    // 5. Популярные за сегодня
    const todayPopular = useMemo(() => {
        const salesToday = history.filter((h: any) => h.type === 'sale' && h.date.startsWith(todayStr) && h.items);
        const counts: Record<string, { name: string, count: number, image: string, details?: string }> = {};

        salesToday.forEach((s: any) => {
            s.items.forEach((item: any) => {
                if (!counts[item.id]) {
                    const flower = flowers.find((f: any) => f.id === item.id);
                    counts[item.id] = {
                        name: item.name,
                        count: 0,
                        image: flower?.image || 'https://via.placeholder.com/48?text=Букет',
                        details: item.details
                    };
                }
                counts[item.id].count += item.quantity;
            });
        });

        return Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 5);
    }, [history, flowers, todayStr]);

    // 6. Последние 5 продаж
    const recentSales = useMemo(() => {
        return history.filter((h: any) => h.type === 'sale').slice(0, 10);
    }, [history]);

    return (
        <div className={styles.dashboard}>
            <div>
                <h1 className={styles.dashboard__greeting}>Добро пожаловать! 👋</h1>
                <p className={styles.dashboard__subtitle}>Вот краткий обзор вашего магазина на сегодня.</p>
            </div>

            {activeRequest && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', backgroundColor: 'var(--badge-positive-bg)', border: '1px solid var(--primary)', borderRadius: 'var(--radius-lg)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--badge-positive-text)' }}>
                        <ClipboardList size={24} />
                        <div>
                            <div style={{ fontWeight: 600 }}>Активная заявка на закупку</div>
                            <div style={{ fontSize: '0.85rem' }}>{activeRequest.items.length} позиций на сумму {activeRequest.totalAmount.toLocaleString('ru-RU')} ₽.</div>
                        </div>
                    </div>
                    <Link href="/stock" style={{ padding: '8px 16px', backgroundColor: 'var(--primary)', color: 'var(--primary-text)', borderRadius: 'var(--radius-md)', fontWeight: 500 }}>Перейти к остаткам</Link>
                </div>
            )}

            {/* Быстрые действия */}
            <div className={styles.dashboard__actions}>
                <Link href="/sales" className={styles['quick-action-btn']}><ShoppingCart size={18} /> Продажа</Link>
                <Link href="/purchases" className={`${styles['quick-action-btn']} ${styles['quick-action-btn--secondary']}`}><Package size={18} /> Закупка</Link>
            </div>

            {/* Сетка 2x2 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>

                {/* 1. Продажи */}
                <Widget title="Продажи за сегодня" icon={<TrendingUp size={18} />} value={`${todaySales.toLocaleString('ru-RU')} ₽`} footer="Сумма всех продаж" />

                {/* 2. Закупки */}
                <Widget title="Закупки за сегодня" icon={<Package size={18} />} value={`${todayPurchases.toLocaleString('ru-RU')} ₽`} footer="Сумма всех закупок" />

                {/* 3. Остатки (Список) */}
                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '20px', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                            <AlertTriangle size={18} /> Остатки на складе
                        </div>
                        <Link href="/stock" style={{ fontSize: '0.8rem', color: 'var(--primary)' }}>Все остатки</Link>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {stockList.map((f: any) => (
                            <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ position: 'relative', width: 24, height: 24 }}>
                                    <Image src={f.image} alt={f.name} fill style={{ objectFit: 'cover', borderRadius: '4px' }} unoptimized />
                                </div>
                                <span style={{ fontSize: '0.85rem', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</span>
                                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{inventory[f.id] || 0} шт.</span>
                            </div>
                        ))}
                        {stockList.length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Склад пуст</span>}
                    </div>
                </div>

                {/* 4. Прибыль с табами */}
                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '20px', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                            <Receipt size={18} /> Прибыль
                        </div>
                        <div style={{ display: 'flex', gap: '4px', backgroundColor: 'var(--bg-main)', padding: '2px', borderRadius: 'var(--radius-md)' }}>
                            {['day', 'week', 'month'].map((p) => (
                                <button
                                    key={p}
                                    onClick={() => setProfitPeriod(p as any)}
                                    style={{
                                        padding: '4px 8px', fontSize: '0.75rem', borderRadius: '4px',
                                        backgroundColor: profitPeriod === p ? 'var(--primary)' : 'transparent',
                                        color: profitPeriod === p ? 'var(--primary-text)' : 'var(--text-muted)',
                                        fontWeight: 500, border: 'none', cursor: 'pointer'
                                    }}
                                >
                                    {p === 'day' ? 'День' : p === 'week' ? 'Нед.' : 'Мес.'}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div style={{ fontSize: '1.8rem', fontWeight: 700, color: profit >= 0 ? 'var(--text-main)' : '#ef4444' }}>
                        {profit.toLocaleString('ru-RU')} ₽
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: 'auto' }}>
                        Чистая прибыль (выручка - себестоимость)
                    </div>
                </div>

            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                {/* Популярные за сегодня */}
                <div className={styles['popular-section']}>
                    <h2 className={styles['popular-section__title']}><TrendingUp size={20} /> Популярные сегодня</h2>
                    <div className={styles['popular-section__list-wrapper']}>
                        <div className={styles['popular-list']}>
                            {todayPopular.length > 0 ? todayPopular.map((item, idx) => (
                                <div key={idx} className={styles['popular-item']} style={{ alignItems: 'flex-start' }}>
                                    <div style={{ position: 'relative', width: 48, height: 48, borderRadius: '8px', overflow: 'hidden', flexShrink: 0 }}>
                                        <Image src={item.image} alt={item.name} fill sizes="48px" style={{ objectFit: 'cover' }} unoptimized />
                                    </div>
                                    <div className={styles['popular-item__info']} style={{ flex: 1, minWidth: 0 }}>
                                        <div className={styles['popular-item__name']}>{item.name}</div>
                                        <div className={styles['popular-item__stock']}>Продано: {item.count} шт.</div>
                                        {item.details && (
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', whiteSpace: 'normal', lineHeight: 1.2 }}>
                                                {item.details}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )) : <div className={styles['empty-state']}>Пока нет продаж за сегодня</div>}
                        </div>
                    </div>
                </div>

                {/* Последние продажи с деталями */}
                <div className={styles['popular-section']}>
                    <h2 className={styles['popular-section__title']}><Receipt size={20} /> Последние продажи</h2>
                    <div className={styles['popular-section__list-wrapper']}>
                        <div className={styles['popular-list']}>
                            {recentSales.length > 0 ? recentSales.map((sale: any) => (
                                <div key={sale.id} className={styles['popular-item']} style={{ flexDirection: 'column', alignItems: 'stretch', gap: '8px', padding: '16px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Чек #{sale.id.slice(0, 4)}</span>
                                        <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--primary)' }}>{sale.amount.toLocaleString('ru-RU')} ₽</span>
                                    </div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {new Date(sale.date).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-main)', display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                                        {sale.items?.map((i: any) => (
                                            <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    <span>{i.name} <span style={{ color: 'var(--text-muted)' }}>{i.quantity} шт.</span></span>
                                                    {i.details && (
                                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{i.details}</span>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )) : <div className={styles['empty-state']}>Нет недавних продаж</div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}