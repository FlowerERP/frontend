'use client';

import { useState, useMemo, useCallback, useSyncExternalStore, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Search, ShoppingBag, X, CheckCircle2, Star } from 'lucide-react';
import { Flower as FlowerType } from '../../lib/types';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { inventoryService, subscribeToInventory } from '../../lib/services/inventory'; // Сервис остатков
import { typeService, subscribeToTypes } from '../../lib/services/types';
import { historyService } from '../../lib/services/history';
import { favoritesService, subscribeToFavorites } from '../../lib/services/favorites';
import { usePersistentCart } from '../../lib/hooks/usePersistentCart';
import { useToast } from '../../providers/ToastProvider';
import { Counter } from '../../components/ui/Counter/Counter';
import styles from './page.module.css';

const EMPTY_ARRAY: any[] = [];
const EMPTY_INVENTORY = {}; // Стабильная ссылка для сервера

export default function PurchasesPage() {
  const flowers = useSyncExternalStore(
      subscribeToFlowers,
      () => flowerService.getFlowers(),
      () => EMPTY_ARRAY
  );

  const types = useSyncExternalStore(
      subscribeToTypes,
      () => typeService.getTypes(),
      () => EMPTY_ARRAY
  );

  const favorites = useSyncExternalStore(
      subscribeToFavorites,
      () => favoritesService.getFavorites(),
      () => EMPTY_ARRAY
  );

  // Подписываемся на инвентарь
  const inventory = useSyncExternalStore(
      subscribeToInventory,
      () => inventoryService.getInventory(),
      () => EMPTY_INVENTORY
  );

  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const { cart, setCart, isHydrated } = usePersistentCart('purchases-cart', flowers);

  const [isSuccess, setIsSuccess] = useState(false);

  const cartPanelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Автофокус на поиск при загрузке
  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  // Глобальная блокировка Tab (Tab ведет только в корзину)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && cartPanelRef.current && !cartPanelRef.current.contains(document.activeElement)) {
        if (cart.length === 0) {
          e.preventDefault();
          return;
        }
        const firstPriceInput = cartPanelRef.current.querySelector('input[data-role="price"]');
        if (firstPriceInput) {
          e.preventDefault();
          (firstPriceInput as HTMLElement).focus();
        }
      }
    };

    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, [cart.length]);

  // Ловушка фокуса внутри корзины
  const handleCartKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return;

    const focusableElements = cartPanelRef.current?.querySelectorAll(
        'input[data-role="price"], input[data-role="quantity"], button.btn-checkout'
    ) as NodeListOf<HTMLElement>;

    if (!focusableElements || focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (e.shiftKey && document.activeElement === firstElement) {
      e.preventDefault();
      lastElement.focus();
    } else if (!e.shiftKey && document.activeElement === lastElement) {
      e.preventDefault();
      firstElement.focus();
    }
  };

  // Сортировка типов: сначала избранные
  const sortedTypes = useMemo(() => {
    return [...types].sort((a, b) => {
      const isAFav = favorites.includes(a.id);
      const isBFav = favorites.includes(b.id);
      if (isAFav && !isBFav) return -1;
      if (!isAFav && isBFav) return 1;
      return 0;
    });
  }, [types, favorites]);

  const handleToggleFavorite = (e: React.MouseEvent, typeId: string) => {
    e.stopPropagation();
    favoritesService.toggleFavorite(typeId);
    window.dispatchEvent(new Event('favorites-updated'));
  };

  // Фильтрация и сортировка товаров
  const filteredAndSortedFlowers = useMemo(() => {
    return [...flowers]
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
        .filter((f) => {
          const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase());
          const matchesCategory = selectedCategory === 'all' || f.typeId === selectedCategory;
          return matchesSearch && matchesCategory;
        });
  }, [flowers, searchQuery, selectedCategory]);

  const handleCardClick = (flower: FlowerType) => {
    const existingItem = cart.find((item) => item.flower.id === flower.id);

    if (existingItem) {
      setCart(cart.filter((item) => item.flower.id !== flower.id));
    } else {
      setCart([...cart, { flower, quantity: 10, customPrice: flower.purchasePrice || 0 }]); // Берем цену закупки
    }
  };

  const handleRemoveFromCart = (id: string) => {
    setCart(cart.filter((item) => item.flower.id !== id));
  };

  const handleQuantityChange = (id: string, quantity: number) => {
    setCart(
        cart.map((item) =>
            item.flower.id === id ? { ...item, quantity } : item
        )
    );
  };

  const handlePriceChange = (id: string, price: number) => {
    const newPrice = isNaN(price) || price < 0 ? 0 : price;
    setCart(
        cart.map((item) =>
            item.flower.id === id ? { ...item, customPrice: newPrice } : item
        )
    );
  };

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.customPrice * item.quantity, 0);
  }, [cart]);

  const cartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  // Проведение закупки
  const handleCheckout = useCallback(() => {
    if (cart.length === 0) return;

    try {
      // 1. Обновляем остатки (в сервисе инвентаря)
      cart.forEach(item => {
        inventoryService.updateStock(item.flower.id, item.quantity);
      });

      // 2. Записываем в историю
      historyService.addRecord('purchase', cartTotal, cartCount);

      // 3. Уведомляем подписчиков
      window.dispatchEvent(new Event('history-updated'));

      // 4. Очищаем корзину
      setCart([]);
      localStorage.removeItem('purchases-cart');

      setIsSuccess(true);
      showToast('Закупка успешно проведена!', 'success');
      setTimeout(() => setIsSuccess(false), 3000);
    } catch (error) {
      console.error(error);
      showToast('Ошибка при проведении закупки', 'error');
    }
  }, [cart, cartTotal, cartCount, setCart, showToast]);

  if (!isHydrated) return null;

  return (
      <div className={styles.page}>
        <div className={styles['main-content']}>
          {/* Поиск */}
          <div className={styles['search-bar']}>
            <Search size={18} color="var(--text-muted)" />
            <input
                ref={searchInputRef}
                type="text"
                placeholder="Поиск товара по названию..."
                className={styles['search-input']}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                tabIndex={-1}
            />
          </div>

          {/* Фильтры */}
          <div className={styles['category-tabs']}>
            <button
                className={`${styles['category-tab']} ${selectedCategory === 'all' ? styles['category-tab--active'] : ''}`}
                onClick={() => setSelectedCategory('all')}
                tabIndex={-1}
            >
              Все
            </button>
            {sortedTypes.map((type) => {
              const isFavorite = favorites.includes(type.id);
              const isSelected = selectedCategory === type.id;

              return (
                  <div
                      key={type.id}
                      className={`${styles['category-tab-wrapper']} ${isFavorite ? styles['category-tab-wrapper--favorite'] : ''}`}
                  >
                    <button
                        className={`${styles['category-tab']} ${isSelected ? styles['category-tab--active'] : ''}`}
                        onClick={() => setSelectedCategory(type.id)}
                        tabIndex={-1}
                    >
                      {type.name}
                    </button>
                    <button
                        className={styles['favorite-btn']}
                        onClick={(e) => handleToggleFavorite(e, type.id)}
                        title={isFavorite ? "Убрать из избранного" : "В избранное"}
                        tabIndex={-1}
                    >
                      {isFavorite ? <Star size={14} fill="currentColor" /> : <Star size={14} />}
                    </button>
                  </div>
              );
            })}
          </div>

          {/* Сетка товаров */}
          <div className={styles['flowers-grid']}>
            {filteredAndSortedFlowers.map((flower) => {
              const isSelected = cart.some((item) => item.flower.id === flower.id);
              const stock = inventory[flower.id] || 0; // Берем остаток из инвентаря

              return (
                  <div
                      key={flower.id}
                      className={`${styles['flower-card']} ${isSelected ? styles['flower-card--selected'] : ''}`}
                      onClick={() => handleCardClick(flower)}
                      style={{ userSelect: 'none' }}
                      tabIndex={-1}
                  >
                    <div className={styles['flower-card__image']}>
                      <Image
                          src={flower.image}
                          alt={flower.name}
                          fill
                          sizes="(max-width: 768px) 100vw, 200px"
                          style={{ objectFit: 'cover' }}
                          unoptimized={flower.image.startsWith('data:')}
                          draggable={false}
                      />
                    </div>
                    <div className={styles['flower-card__content']}>
                      <div className={styles['flower-card__title']}>{flower.name}</div>
                      <div className={styles['flower-card__price']}>{flower.purchasePrice || 0} ₽ / шт.</div>
                      <div className={styles['flower-card__stock']}>На складе: {stock} шт.</div>
                    </div>
                  </div>
              );
            })}
            {filteredAndSortedFlowers.length === 0 && (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)', padding: '32px' }}>
                  Ничего не найдено
                </div>
            )}
          </div>
        </div>

        {/* Корзина */}
        <div
            className={styles['cart-panel']}
            ref={cartPanelRef}
            onKeyDown={handleCartKeyDown}
        >
          <h2 className={styles['cart-title']}>Анкета закупки</h2>

          {isSuccess && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '12px', backgroundColor: 'var(--badge-positive-bg)',
                color: 'var(--badge-positive-text)', borderRadius: 'var(--radius-md)', marginBottom: '16px'
              }}>
                <CheckCircle2 size={18} /> Закупка успешно проведена!
              </div>
          )}

          {cart.length === 0 && !isSuccess ? (
              <div className={styles['empty-cart']}>
                Нажмите на карточку товара, чтобы добавить его в закупку.
              </div>
          ) : (
              <>
                <div className={styles['cart-list']}>
                  {cart.map((item) => (
                      <div key={item.flower.id} className={styles['cart-item']}>
                        <div className={styles['cart-item__info']}>
                          <span className={styles['cart-item__name']}>{item.flower.name}</span>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>

                            <input
                                type="number"
                                value={item.customPrice}
                                onChange={(e) => handlePriceChange(item.flower.id, parseInt(e.target.value))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Tab' && !e.shiftKey) {
                                    e.preventDefault();
                                    const currentItem = e.currentTarget.closest('.' + styles['cart-item']);
                                    const nextInput = currentItem?.querySelector('input[data-role="quantity"]');
                                    if (nextInput) (nextInput as HTMLElement).focus();
                                  }
                                }}
                                data-role="price"
                                className={styles['cart-item__price-input']}
                            />

                            <span>₽ × {item.quantity} = {item.customPrice * item.quantity} ₽</span>
                          </div>
                        </div>
                        <div className={styles['cart-item__controls']}>
                          <div
                              onKeyDown={(e) => {
                                if (e.key === 'Tab' && !e.shiftKey) {
                                  e.preventDefault();
                                  const currentItem = e.currentTarget.closest('.' + styles['cart-item']);
                                  const nextCartItem = currentItem?.nextElementSibling;

                                  if (nextCartItem) {
                                    const nextPriceInput = nextCartItem.querySelector('input[data-role="price"]');
                                    if (nextPriceInput) (nextPriceInput as HTMLElement).focus();
                                  } else {
                                    const checkoutBtn = document.querySelector('.btn-checkout');
                                    if (checkoutBtn) (checkoutBtn as HTMLElement).focus();
                                  }
                                }
                              }}
                          >
                            <Counter
                                value={item.quantity}
                                onChange={(val) => handleQuantityChange(item.flower.id, val)}
                            />
                          </div>

                          <button
                              className={styles['cart-item__remove']}
                              onClick={() => handleRemoveFromCart(item.flower.id)}
                              tabIndex={-1}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>
                  ))}
                </div>

                <div className={styles['cart-summary']}>
                  <div className={styles['cart-summary__row']}>
                    <span>Позиций:</span>
                    <span>{cart.length}</span>
                  </div>
                  <div className={styles['cart-summary__row']}>
                    <span>Всего единиц:</span>
                    <span>{cartCount} шт.</span>
                  </div>
                  <div className={`${styles['cart-summary__row']} ${styles['cart-summary__total']}`}>
                    <span>Итого:</span>
                    <span>{cartTotal.toLocaleString('ru-RU')} ₽</span>
                  </div>
                </div>

                <div className={styles['cart-actions']}>
                  <button className={`${styles['btn-buy']} btn-checkout`} onClick={handleCheckout}>
                    <ShoppingBag size={18} /> Провести закупку
                  </button>
                </div>
              </>
          )}
        </div>
      </div>
  );
}