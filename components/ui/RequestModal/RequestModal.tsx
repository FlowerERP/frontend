'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import { Flower, RequestItem } from '../../../lib/types';
import { useFavorites } from '../../../lib/hooks/useFavorites';
import { useDebouncedValue } from '../../../lib/hooks/useDebouncedValue';
import { useIncrementalList } from '../../../lib/hooks/useIncrementalList';
import { buildProductSuggestions, matchesProductSearch } from '../../../lib/utils/product-search';
import { Counter } from '../Counter/Counter';
import { NumberInput } from '../NumberInput/NumberInput';
import { Modal } from '../Modal/Modal';
import { FavoriteButton } from '../FavoriteButton/FavoriteButton';
import { SearchInput } from '../SearchInput/SearchInput';
import { ListFooter } from '../ListFooter/ListFooter';
import styles from './RequestModal.module.css';

interface RequestModalProps {
    isOpen: boolean;
    onClose: () => void;
    flowers: Flower[];
    initialRequest?: { items: RequestItem[] } | null;
    onSave: (items: RequestItem[]) => void; // <--- Добавили проп
}

export const RequestModal = ({ isOpen, onClose, flowers, initialRequest, onSave }: RequestModalProps) => {
    const { favorites, toggleFavorite } = useFavorites();
    const [searchQuery, setSearchQuery] = useState('');
    const debouncedSearchQuery = useDebouncedValue(searchQuery, 200);
    const [cart, setCart] = useState<RequestItem[]>(() =>
        (isOpen && initialRequest ? initialRequest.items : [])
    );

    const filteredFlowers = useMemo(() => {
        return flowers.filter((flower) =>
            matchesProductSearch(flower.name, debouncedSearchQuery),
        );
    }, [flowers, debouncedSearchQuery]);

    const searchSuggestions = useMemo(() => {
        return buildProductSuggestions(flowers, debouncedSearchQuery, {
            limit: 8,
            getHint: (flower) => `${flower.purchasePrice || 0} ₽`,
        });
    }, [flowers, debouncedSearchQuery]);

    const flowerList = useIncrementalList(filteredFlowers, {
        pageSize: 20,
        resetKey: debouncedSearchQuery,
    });

    // Считаем итоговую сумму на лету
    const totalAmount = useMemo(() => {
        return cart.reduce((sum, item) => sum + (item.customPrice || 0) * (item.quantity || 0), 0);
    }, [cart]);

    const handleCardClick = (flower: Flower) => {
        const existing = cart.find((i) => i.flowerId === flower.id);
        if (existing) {
            setCart(cart.filter((i) => i.flowerId !== flower.id));
        } else {
            setCart([...cart, {
                flowerId: flower.id,
                name: flower.name,
                image: flower.image,
                quantity: 10,
                customPrice: flower.purchasePrice || 0
            }]);
        }
    };

    const updateItem = (id: string, updates: Partial<RequestItem>) => {
        setCart(cart.map(i => i.flowerId === id ? { ...i, ...updates } : i));
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault(); // Предотвращаем перезагрузку страницы

        // Фильтруем позиции, где количество или цена равны 0
        const validItems = cart.filter(item => item.quantity > 0 && item.customPrice > 0);

        // Вызываем функцию из родительского компонента
        onSave(validItems);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={initialRequest ? "Редактировать заявку" : "Новая заявка на закупку"}
            size="large"
        >
            {/* Оборачиваем в форму для работы Enter */}
            <form onSubmit={handleSave} className={styles['modal-layout']}>

                {/* Левая колонка: Список товаров */}
                <div className={styles['left-col']}>
                    <SearchInput
                        className={styles['request-search']}
                        value={searchQuery}
                        onChange={setSearchQuery}
                        suggestions={searchSuggestions}
                        placeholder="Поиск товара..."
                        ariaLabel="Поиск товара"
                    />

                    {flowerList.visibleItems.map(flower => {
                        const isSelected = cart.some(i => i.flowerId === flower.id);
                        return (
                            <div
                                key={flower.id}
                                onClick={() => handleCardClick(flower)}
                                className={styles['flower-list-item']}
                                style={{ backgroundColor: isSelected ? 'var(--badge-positive-bg)' : 'transparent' }}
                            >
                                <div style={{ position: 'relative', width: 48, height: 48 }}>
                                    <Image
                                        src={flower.image}
                                        alt={flower.name}
                                        fill
                                        sizes="48px"
                                        style={{ objectFit: 'cover', borderRadius: '8px' }}
                                        unoptimized={flower.image.startsWith('data:')}
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                    <span style={{ fontSize: '1rem', fontWeight: 500 }}>{flower.name}</span>
                                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{flower.purchasePrice || 0} ₽ / шт.</span>
                                </div>
                                <FavoriteButton
                                    size="sm"
                                    isFavorite={favorites.includes(flower.id)}
                                    onToggle={() => toggleFavorite(flower.id)}
                                    className={styles['flower-list-item__favorite']}
                                />
                            </div>
                        )
                    })}
                    {filteredFlowers.length === 0 && (
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '20px 0' }}>
                            Ничего не найдено
                        </div>
                    )}
                    <ListFooter
                        sentinelRef={flowerList.sentinelRef}
                        hasMore={flowerList.hasMore}
                        onShowMore={flowerList.loadMore}
                        visibleCount={flowerList.visibleCount}
                        total={flowerList.total}
                    />
                </div>

                {/* Правая колонка: Корзина заявки */}
                <div className={styles['right-col']}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '16px' }}>В заявке</h3>
                    <div style={{ flex: 1, overflowY: 'auto' }}>
                        {cart.map(item => (
                            <div key={item.flowerId} className={styles['cart-item']}>
                                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                                    <span style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '4px' }}>{item.name}</span>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <NumberInput
                                            value={item.customPrice}
                                            onChange={(val) => updateItem(item.flowerId, { customPrice: val })}
                                            className={styles['price-input']}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Tab' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    const parent = e.currentTarget.closest('.' + styles['cart-item']);
                                                    const counterInput = parent?.querySelector('input[data-role="quantity"]');
                                                    if (counterInput) (counterInput as HTMLElement).focus();
                                                }
                                            }}
                                        />
                                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>₽</span>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                                    <div
                                        onKeyDown={(e) => {
                                            if (e.key === 'Tab' && !e.shiftKey) {
                                                e.preventDefault();
                                                const parent = e.currentTarget.closest('.' + styles['cart-item']);
                                                const nextItem = parent?.nextElementSibling;

                                                if (nextItem) {
                                                    const nextPriceInput = nextItem.querySelector('input[type="text"]');
                                                    if (nextPriceInput) (nextPriceInput as HTMLElement).focus();
                                                } else {
                                                    // Если это последний товар, Tab переводит на кнопку сохранения
                                                    const saveBtn = e.currentTarget.closest('form')?.querySelector('button[type="submit"]');
                                                    if (saveBtn) (saveBtn as HTMLElement).focus();
                                                }
                                            }
                                        }}
                                    >
                                        <Counter value={item.quantity} onChange={(val) => updateItem(item.flowerId, { quantity: val })} />
                                    </div>

                                    <button
                                        type="button" // Важно: чтобы Enter не отправлял форму при удалении
                                        onClick={() => handleCardClick(flowers.find(f => f.id === item.flowerId)!)}
                                        style={{ color: '#ef4444', fontSize: '0.75rem', background: 'transparent', border: 'none', cursor: 'pointer' }}
                                        tabIndex={-1}
                                    >
                                        Удалить
                                    </button>
                                </div>
                            </div>
                        ))}
                        {cart.length === 0 && (
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', marginTop: '20px' }}>
                                Выберите товары из списка
                            </div>
                        )}
                    </div>

                    <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                        {/* Блок с итоговой суммой */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', fontSize: '1.1rem', fontWeight: 600 }}>
                            <span>Итого:</span>
                            <span>{totalAmount.toLocaleString('ru-RU')} ₽</span>
                        </div>

                        <button type="submit" className={styles['btn-save']}>
                            {initialRequest ? 'Сохранить изменения' : 'Создать заявку'}
                        </button>
                    </div>
                </div>

            </form>
        </Modal>
    );
};