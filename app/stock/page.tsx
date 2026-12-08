'use client';

import { useState, useSyncExternalStore, useCallback } from 'react';
import Image from 'next/image';
import { Package, Plus, CheckCircle2, XCircle, Edit2, Clock } from 'lucide-react';
import { Flower as FlowerType } from '../../lib/types';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { inventoryService, subscribeToInventory } from '../../lib/services/inventory';
import { historyService } from '../../lib/services/history';
import { requestService, subscribeToRequest, RequestItem } from '../../lib/services/purchase-requests';
import { useToast } from '../../providers/ToastProvider';
import { RequestModal } from '../../components/ui/RequestModal/RequestModal';
import styles from '../assortment/page.module.css';

// Стабильные ссылки для серверного рендеринга
const EMPTY_ARRAY: any[] = [];
const EMPTY_INVENTORY = {};

export default function StockPage() {
    const flowers = useSyncExternalStore(subscribeToFlowers, () => flowerService.getFlowers(), () => EMPTY_ARRAY);
    const inventory = useSyncExternalStore(subscribeToInventory, () => inventoryService.getInventory(), () => EMPTY_INVENTORY);

    const activeRequest = useSyncExternalStore(subscribeToRequest, () => requestService.getActiveRequest(), () => null);
    const history = useSyncExternalStore(subscribeToRequest, () => requestService.getHistory(), () => EMPTY_ARRAY);

    const { showToast } = useToast();
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Сохранение заявки (создание или редактирование)
    const handleSaveRequest = (items: RequestItem[]) => {
        if (items.length === 0) {
            requestService.clearActiveRequest();
            showToast('Заявка отменена', 'info');
        } else {
            requestService.saveActiveRequest(items);
            showToast(activeRequest ? 'Заявка обновлена' : 'Заявка успешно создана', 'success');
        }

        window.dispatchEvent(new Event('request-updated'));
        setIsModalOpen(false);
    };

    // Завершение заявки (пополнение склада)
    const handleCompleteRequest = useCallback(() => {
        if (!activeRequest) return;

        const totalItems = activeRequest.items.reduce((sum, item) => sum + item.quantity, 0);

        // Пополняем остатки
        activeRequest.items.forEach(item => {
            inventoryService.updateStock(item.flowerId, item.quantity);
        });

        // Записываем в историю операций
        historyService.addRecord('purchase', activeRequest.totalAmount, totalItems);

        // Завершаем заявку
        requestService.completeRequest();

        // Уведомляем
        window.dispatchEvent(new Event('history-updated'));
        window.dispatchEvent(new Event('request-updated'));

        showToast('Заявка завершена! Товары добавлены на склад.', 'success');
    }, [activeRequest, showToast]);

    // Отмена заявки
    const handleCancelRequest = () => {
        if (confirm('Вы уверены, что хотите отменить заявку? Она будет удалена без возможности восстановления.')) {
            requestService.clearActiveRequest();
            window.dispatchEvent(new Event('request-updated'));
            showToast('Заявка отменена', 'info');
        }
    };

    return (
        <div>
            <div className={styles['page-header']}>
                <h1 className={styles.title}><Package size={24} /> Остатки на складе</h1>
                <button className={styles['add-button']} onClick={() => setIsModalOpen(true)}>
                    <Plus size={18} /> Создать заявку на закупку
                </button>
            </div>

            {/* --- БЛОК АКТИВНОЙ ЗАЯВКИ --- */}
            {activeRequest && (
                <div style={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--primary)', borderRadius: 'var(--radius-lg)', padding: '20px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                        <div>
                            <h2 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#f59e0b' }}></span>
                                Активная заявка на закупку
                            </h2>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px', display: 'flex', gap: '16px' }}>
                                <span>Создана: {new Date(activeRequest.createdAt).toLocaleString('ru-RU')}</span>
                                <span>Завершена: —</span>
                                <span style={{ fontWeight: 600 }}>Сумма: {activeRequest.totalAmount.toLocaleString('ru-RU')} ₽</span>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button onClick={() => setIsModalOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                                <Edit2 size={14} /> Редактировать
                            </button>
                            <button onClick={handleCompleteRequest} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', backgroundColor: 'var(--badge-positive-bg)', color: 'var(--badge-positive-text)', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', fontWeight: 600 }}>
                                <CheckCircle2 size={14} /> Завершить
                            </button>
                            <button onClick={handleCancelRequest} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 12px', backgroundColor: 'rgba(239,68,68,0.1)', color: '#ef4444', borderRadius: 'var(--radius-md)', fontSize: '0.85rem', fontWeight: 600 }}>
                                <XCircle size={14} /> Отменить
                            </button>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px' }}>
                        {activeRequest.items.map((item: any) => (
                            <div key={item.flowerId} style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: 'var(--bg-main)', padding: '4px 12px', borderRadius: '16px', fontSize: '0.85rem' }}>
                                <span style={{ fontWeight: 500 }}>{item.name}</span>
                                <span style={{ color: 'var(--text-muted)' }}>{item.quantity} шт. × {item.customPrice} ₽</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* --- ТАБЛИЦА ОСТАТКОВ --- */}
            <div className={styles['table-container']}>
                <table className={styles.table}>
                    <thead>
                    <tr>
                        <th>Товар</th>
                        <th>Остаток</th>
                        <th>Статус</th>
                    </tr>
                    </thead>
                    <tbody>
                    {flowers.map((flower) => {
                        const stock = inventory[flower.id] || 0;
                        return (
                            <tr key={flower.id}>
                                <td>
                                    <div className={styles['flower-cell']}>
                                        <div style={{ position: 'relative', width: 40, height: 40 }}>
                                            <Image src={flower.image} alt={flower.name} fill sizes="40px" style={{ objectFit: 'cover', borderRadius: '8px' }} unoptimized={flower.image.startsWith('data:')} />
                                        </div>
                                        <div className={styles['flower-name']}>{flower.name}</div>
                                    </div>
                                </td>
                                <td style={{ fontWeight: 600 }}>{stock} шт.</td>
                                <td>
                                    {stock === 0 ? (
                                        <span style={{ color: '#ef4444', fontSize: '0.85rem' }}>Нет в наличии</span>
                                    ) : stock < 10 ? (
                                        <span style={{ color: '#f59e0b', fontSize: '0.85rem' }}>Заканчивается</span>
                                    ) : (
                                        <span style={{ color: 'var(--badge-positive-text)', fontSize: '0.85rem' }}>В наличии</span>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </div>

            {/* --- ИСТОРИЯ ЗАЯВОК --- */}
            {history.length > 0 && (
                <div style={{ marginTop: '40px' }}>
                    <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Clock size={20} /> История заявок на закупку
                    </h2>
                    <div className={styles['table-container']}>
                        <table className={styles.table}>
                            <thead>
                            <tr>
                                <th>Создана</th>
                                <th>Завершена</th>
                                <th>Позиций</th>
                                <th>Сумма</th>
                            </tr>
                            </thead>
                            <tbody>
                            {history.map((req: any) => (
                                <tr key={req.id}>
                                    <td>{new Date(req.createdAt).toLocaleString('ru-RU')}</td>
                                    <td>{req.completedAt ? new Date(req.completedAt).toLocaleString('ru-RU') : '—'}</td>
                                    <td>{req.items.length} шт.</td>
                                    <td style={{ fontWeight: 600 }}>{req.totalAmount.toLocaleString('ru-RU')} ₽</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Модалка заявки */}
            <RequestModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                flowers={flowers}
                initialRequest={activeRequest}
                onSave={handleSaveRequest} // <--- Передаем функцию сохранения
            />
        </div>
    );
}