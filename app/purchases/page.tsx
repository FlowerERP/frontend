'use client';

import { memo, useState, useMemo, useCallback, useSyncExternalStore, useRef, useEffect } from 'react';
import Image from 'next/image';
import { ShoppingBag, X, CheckCircle2 } from 'lucide-react';
import { Flower as FlowerType, ProductType } from '../../lib/types';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { inventoryService, subscribeToInventory } from '../../lib/services/inventory'; // Сервис остатков
import { typeService, subscribeToTypes } from '../../lib/services/types';
import { historyService } from '../../lib/services/history';
import { getStoreStorageKey } from '../../lib/services/store-scope';
import { usePersistentCart } from '../../lib/hooks/usePersistentCart';
import { useFavorites } from '../../lib/hooks/useFavorites';
import { useDebouncedValue } from '../../lib/hooks/useDebouncedValue';
import { useIncrementalList } from '../../lib/hooks/useIncrementalList';
import { usePersistentViewMode, ProductViewMode } from '../../lib/hooks/usePersistentViewMode';
import { matchesTypeFilter } from '../../lib/utils/product-filter';
import { buildProductSuggestions, matchesProductSearch } from '../../lib/utils/product-search';
import { parseNumericInput } from '../../lib/utils/numeric';
import { useToast } from '../../providers/ToastProvider';
import { QUICK_PURCHASE_QUANTITIES } from '../../shared/constants/cart';
import { Counter } from '../../components/ui/Counter/Counter';
import { FavoriteButton } from '../../components/ui/FavoriteButton/FavoriteButton';
import { SearchInput } from '../../components/ui/SearchInput/SearchInput';
import { ViewToggle } from '../../components/ui/ViewToggle/ViewToggle';
import { ListFooter } from '../../components/ui/ListFooter/ListFooter';
import styles from './page.module.css';

const EMPTY_FLOWERS: FlowerType[] = [];
const EMPTY_TYPES: ProductType[] = [];
const EMPTY_INVENTORY: Record<string, number> = {}; // Стабильная ссылка для сервера
const PURCHASES_PAGE_SIZE = 24;

interface PurchaseProductCardProps {
  flower: FlowerType;
  stock: number;
  isSelected: boolean;
  isFavorite: boolean;
  viewMode: ProductViewMode;
  onToggle: (flower: FlowerType) => void;
  onQuickAdd: (flower: FlowerType, quantity: number) => void;
  onToggleFavorite: (id: string) => void;
}

const PurchaseProductCard = memo(({
  flower,
  stock,
  isSelected,
  isFavorite,
  viewMode,
  onToggle,
  onQuickAdd,
  onToggleFavorite,
}: PurchaseProductCardProps) => {
  const isList = viewMode === 'list';
  const cardClassName = [
    styles['flower-card'],
    isSelected ? styles['flower-card--selected'] : '',
    isList ? styles['flower-card--list'] : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cardClassName}
      onClick={() => onToggle(flower)}
      style={{ userSelect: 'none' }}
      tabIndex={-1}
    >
      <div
        className={`${styles['flower-card__image']} ${
          isList ? styles['flower-card__image--list'] : ''
        }`}
      >
        <Image
          src={flower.image}
          alt={flower.name}
          fill
          sizes={isList ? '36px' : '(max-width: 768px) 50vw, 200px'}
          style={{ objectFit: 'cover' }}
          unoptimized={flower.image.startsWith('data:')}
          draggable={false}
        />
        {!isList && (
          <FavoriteButton
            isFavorite={isFavorite}
            onToggle={() => onToggleFavorite(flower.id)}
            className={styles['flower-card__favorite']}
          />
        )}
      </div>
      <div
        className={`${styles['flower-card__content']} ${
          isList ? styles['flower-card__content--list'] : ''
        }`}
      >
        <div
          className={`${styles['flower-card__info']} ${
            isList ? styles['flower-card__info--list'] : ''
          }`}
        >
          <div className={styles['flower-card__title']}>{flower.name}</div>
          <div className={styles['flower-card__price']}>{flower.purchasePrice || 0} ₽ / шт.</div>
          <div
            className={`${styles['flower-card__stock']} ${
              isList ? styles['flower-card__stock--list'] : ''
            }`}
          >
            На складе: {stock} шт.
          </div>
        </div>
        <div
          className={`${styles['flower-card__quick']} ${
            isList ? styles['flower-card__quick--list'] : ''
          }`}
        >
          {QUICK_PURCHASE_QUANTITIES.map((quantity) => (
            <button
              key={quantity}
              type="button"
              className={styles['flower-card__quick-btn']}
              title={`Добавить ${quantity} шт.`}
              aria-label={`Добавить ${quantity} шт.`}
              onClick={(event) => {
                event.stopPropagation();
                onQuickAdd(flower, quantity);
              }}
              tabIndex={-1}
            >
              +{quantity}
            </button>
          ))}
        </div>
        {isList && (
          <FavoriteButton
            isFavorite={isFavorite}
            onToggle={() => onToggleFavorite(flower.id)}
            className={`${styles['flower-card__favorite']} ${styles['flower-card__favorite--list']}`}
          />
        )}
      </div>
    </div>
  );
});
PurchaseProductCard.displayName = 'PurchaseProductCard';

export default function PurchasesPage() {
  const flowers = useSyncExternalStore(
      subscribeToFlowers,
      () => flowerService.getFlowers(),
      () => EMPTY_FLOWERS
  );

  const types = useSyncExternalStore(
      subscribeToTypes,
      () => typeService.getTypes(),
      () => EMPTY_TYPES
  );

  const { favorites, toggleFavorite } = useFavorites();

  // Подписываемся на инвентарь
  const inventory = useSyncExternalStore(
      subscribeToInventory,
      () => inventoryService.getInventory(),
      () => EMPTY_INVENTORY
  );

  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 200);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewMode, setViewMode] = usePersistentViewMode(
    getStoreStorageKey('purchases-view'),
    'cards',
  );

  const cartStorageKey = getStoreStorageKey('purchases-cart');
  const { cart, setCart, isHydrated } = usePersistentCart(cartStorageKey, flowers);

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

  const categoryFlowers = useMemo(() => {
    return [...flowers]
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .filter((flower) => matchesTypeFilter(flower, selectedCategory, favorites));
  }, [flowers, selectedCategory, favorites]);

  const filteredAndSortedFlowers = useMemo(() => {
    return categoryFlowers.filter((flower) =>
      matchesProductSearch(flower.name, debouncedSearchQuery),
    );
  }, [categoryFlowers, debouncedSearchQuery]);

  const searchSuggestions = useMemo(() => {
    return buildProductSuggestions(categoryFlowers, debouncedSearchQuery, {
      limit: 8,
      getHint: (flower) => `${flower.purchasePrice || 0} ₽`,
    });
  }, [categoryFlowers, debouncedSearchQuery]);

  const {
    visibleItems,
    hasMore,
    loadMore,
    sentinelRef,
    total,
    visibleCount,
  } = useIncrementalList(filteredAndSortedFlowers, {
    pageSize: PURCHASES_PAGE_SIZE,
    resetKey: `${debouncedSearchQuery}|${selectedCategory}`,
  });

  const handleCardClick = useCallback((flower: FlowerType) => {
    const existingItem = cart.find((item) => item.flower.id === flower.id);

    if (existingItem) {
      setCart(cart.filter((item) => item.flower.id !== flower.id));
    } else {
      setCart([...cart, { flower, quantity: 10, customPrice: flower.purchasePrice || 0 }]); // Берем цену закупки
    }
  }, [cart, setCart]);

  const handleQuickAdd = useCallback((flower: FlowerType, quantity: number) => {
    const existingItem = cart.find((item) => item.flower.id === flower.id);

    if (existingItem) {
      setCart(
        cart.map((item) =>
          item.flower.id === flower.id
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        ),
      );
    } else {
      setCart([...cart, { flower, quantity, customPrice: flower.purchasePrice || 0 }]);
    }
  }, [cart, setCart]);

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
      // 1. Обновляем остатки одним сохранением
      const stockDeltas: Record<string, number> = {};
      cart.forEach((item) => {
        stockDeltas[item.flower.id] = (stockDeltas[item.flower.id] ?? 0) + item.quantity;
      });
      inventoryService.updateStockBatch(stockDeltas);

      // 2. Записываем в историю
      historyService.addRecord(
          'purchase',
          cartTotal,
          cartCount,
          cart.map((item) => ({
            id: item.flower.id,
            name: item.flower.name,
            quantity: item.quantity,
            price: item.customPrice,
            purchasePrice: item.flower.purchasePrice || 0,
            details: item.flower.description,
            typeId: item.flower.typeId,
          }))
      );

      // 3. Уведомляем подписчиков
      window.dispatchEvent(new Event('history-updated'));

      // 4. Очищаем корзину
      setCart([]);
      localStorage.removeItem(cartStorageKey);

      setIsSuccess(true);
      showToast('Закупка успешно проведена!', 'success');
      setTimeout(() => setIsSuccess(false), 3000);
    } catch (error) {
      console.error(error);
      showToast('Ошибка при проведении закупки', 'error');
    }
  }, [cart, cartTotal, cartCount, setCart, showToast, cartStorageKey]);

  if (!isHydrated) return null;

  return (
      <div className={styles.page}>
        <div className={styles['main-content']}>
          <div className={styles.toolbar}>
            <SearchInput
              className={styles['toolbar__search']}
              inputRef={searchInputRef}
              value={searchQuery}
              onChange={setSearchQuery}
              suggestions={searchSuggestions}
              placeholder="Поиск товара по названию..."
              ariaLabel="Поиск товара"
              tabIndex={-1}
            />
            <ViewToggle value={viewMode} onChange={setViewMode} />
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
            {types.map((type) => {
              const isSelected = selectedCategory === type.id;

              return (
                  <button
                      key={type.id}
                      className={`${styles['category-tab']} ${isSelected ? styles['category-tab--active'] : ''}`}
                      onClick={() => setSelectedCategory(type.id)}
                      tabIndex={-1}
                  >
                    {type.name}
                  </button>
              );
            })}
          </div>

          {/* Сетка товаров */}
          <div
            className={`${styles['flowers-grid']} ${
              viewMode === 'list' ? styles['flowers-grid--list'] : ''
            }`}
          >
            {visibleItems.map((flower) => {
              const isSelected = cart.some((item) => item.flower.id === flower.id);

              return (
                <PurchaseProductCard
                  key={flower.id}
                  flower={flower}
                  stock={inventory[flower.id] || 0}
                  isSelected={isSelected}
                  isFavorite={favorites.includes(flower.id)}
                  viewMode={viewMode}
                  onToggle={handleCardClick}
                  onQuickAdd={handleQuickAdd}
                  onToggleFavorite={toggleFavorite}
                />
              );
            })}
            {filteredAndSortedFlowers.length === 0 && (
                <div className={styles['empty-results']}>
                  Ничего не найдено
                </div>
            )}
            <ListFooter
              sentinelRef={sentinelRef}
              hasMore={hasMore}
              onShowMore={loadMore}
              visibleCount={visibleCount}
              total={total}
            />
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
                                type="text"
                                inputMode="numeric"
                                value={item.customPrice}
                                onChange={(e) => handlePriceChange(item.flower.id, parseNumericInput(e.target.value))}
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