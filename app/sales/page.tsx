'use client';

import { memo, useState, useMemo, useCallback, useSyncExternalStore, useRef, useEffect } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  CheckCircle2,
  Flower2,
  History as HistoryIcon,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Flower as FlowerType, OperationItem, OperationRecord, ProductType } from '../../lib/types';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { inventoryService, subscribeToInventory } from '../../lib/services/inventory';
import { BOUQUET_TYPE_ID, typeService, subscribeToTypes } from '../../lib/services/types';
import { historyService, subscribeToHistory } from '../../lib/services/history';
import { getStoreStorageKey } from '../../lib/services/store-scope';
import { usePersistentCart } from '../../lib/hooks/usePersistentCart';
import { useFavorites } from '../../lib/hooks/useFavorites';
import { useDebouncedValue } from '../../lib/hooks/useDebouncedValue';
import { useIncrementalList } from '../../lib/hooks/useIncrementalList';
import { usePersistentViewMode, ProductViewMode } from '../../lib/hooks/usePersistentViewMode';
import { matchesTypeFilter } from '../../lib/utils/product-filter';
import { buildProductSuggestions, matchesProductSearch } from '../../lib/utils/product-search';
import { calculateSaleInventoryDeltas, calculateSaleTotals } from '../../lib/utils/sale-adjustments';
import { formatDate, formatDateTime, formatMoney } from '../../lib/utils/format';
import { useToast } from '../../providers/ToastProvider';
import { SALE_DISCOUNT_PERCENTS } from '../../shared/constants/cart';
import { getSaleQuickQuantities } from '../../lib/utils/sale-quick-quantities';
import { applyDiscountPercent } from '../../lib/utils/discount';
import { Counter } from '../../components/ui/Counter/Counter';
import { Modal } from '../../components/ui/Modal/Modal';
import { Input } from '../../components/ui/Input/Input';
import { FileInput } from '../../components/ui/FileInput/FileInput';
import { FavoriteButton } from '../../components/ui/FavoriteButton/FavoriteButton';
import { SearchInput } from '../../components/ui/SearchInput/SearchInput';
import { ViewToggle } from '../../components/ui/ViewToggle/ViewToggle';
import { ListFooter } from '../../components/ui/ListFooter/ListFooter';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog/ConfirmDialog';
import { SalesHistoryModal } from '../../components/sales/SalesHistoryModal/SalesHistoryModal';
import { SaleEditModal } from '../../components/sales/SaleEditModal/SaleEditModal';
import styles from './page.module.css';

const EMPTY_FLOWERS: FlowerType[] = [];
const EMPTY_TYPES: ProductType[] = [];
const EMPTY_INVENTORY: Record<string, number> = {};
const EMPTY_HISTORY: OperationRecord[] = [];
const SALES_PAGE_SIZE = 24;

interface SalesProductCardProps {
  flower: FlowerType;
  stock: number;
  isSelected: boolean;
  isFavorite: boolean;
  viewMode: ProductViewMode;
  onToggle: (flower: FlowerType) => void;
  onQuickAdd: (flower: FlowerType, quantity: number) => void;
  onToggleFavorite: (id: string) => void;
}

const SalesProductCard = memo(({
  flower,
  stock,
  isSelected,
  isFavorite,
  viewMode,
  onToggle,
  onQuickAdd,
  onToggleFavorite,
}: SalesProductCardProps) => {
  const isOutOfStock = stock <= 0;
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
      tabIndex={-1}
      style={{
        opacity: isOutOfStock ? 0.5 : 1,
        cursor: isOutOfStock ? 'not-allowed' : 'pointer',
        userSelect: 'none',
      }}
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
          <div className={styles['flower-card__price']}>{flower.price} ₽ / шт.</div>
          <div
            className={`${styles['flower-card__stock']} ${
              isList ? styles['flower-card__stock--list'] : ''
            }`}
            style={{ color: isOutOfStock ? '#ef4444' : 'inherit' }}
          >
            {isOutOfStock ? 'Нет в наличии' : `На складе: ${stock} шт.`}
          </div>
        </div>
        <div
          className={`${styles['flower-card__quick']} ${
            isList ? styles['flower-card__quick--list'] : ''
          }`}
        >
          {getSaleQuickQuantities(flower).map((quantity) => (
            <button
              key={quantity}
              type="button"
              className={styles['flower-card__quick-btn']}
              disabled={isOutOfStock}
              tabIndex={-1}
              onClick={(event) => {
                event.stopPropagation();
                onQuickAdd(flower, quantity);
              }}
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
SalesProductCard.displayName = 'SalesProductCard';

export default function SalesPage() {
  const flowers = useSyncExternalStore(subscribeToFlowers, () => flowerService.getFlowers(), () => EMPTY_FLOWERS);
  const types = useSyncExternalStore(subscribeToTypes, () => typeService.getTypes(), () => EMPTY_TYPES);
  const { favorites, toggleFavorite } = useFavorites();
  const inventory = useSyncExternalStore(subscribeToInventory, () => inventoryService.getInventory(), () => EMPTY_INVENTORY);

  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 200);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewMode, setViewMode] = usePersistentViewMode(
    getStoreStorageKey('sales-view'),
    'cards',
  );
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [pendingDeleteSale, setPendingDeleteSale] = useState<OperationRecord | null>(null);

  const history = useSyncExternalStore(
    subscribeToHistory,
    () => historyService.getHistory(),
    () => EMPTY_HISTORY,
  );
  const sales = useMemo(
    () => history
      .filter((record) => record.type === 'sale')
      .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime()),
    [history],
  );
  const editingSale = editingSaleId
    ? sales.find((record) => record.id === editingSaleId) ?? null
    : null;
  const flowerIds = useMemo(() => new Set(flowers.map((flower) => flower.id)), [flowers]);

  const cartStorageKey = getStoreStorageKey('sales-cart');
  const { cart, setCart, isHydrated } = usePersistentCart(cartStorageKey, flowers);
  const discountStorageKey = getStoreStorageKey('sales-discount');

  const [discountPercent, setDiscountPercent] = useState(0);
  const [loadedDiscountKey, setLoadedDiscountKey] = useState<string | null>(null);

  if (isHydrated && loadedDiscountKey !== discountStorageKey) {
    const stored = Number(window.localStorage.getItem(discountStorageKey));
    const restored = SALE_DISCOUNT_PERCENTS.find((percent) => percent === stored) ?? 0;

    setLoadedDiscountKey(discountStorageKey);
    setDiscountPercent(restored);
  }

  useEffect(() => {
    if (!isHydrated || loadedDiscountKey !== discountStorageKey) return;

    if (discountPercent > 0) {
      window.localStorage.setItem(discountStorageKey, String(discountPercent));
    } else {
      window.localStorage.removeItem(discountStorageKey);
    }
  }, [discountPercent, discountStorageKey, isHydrated, loadedDiscountKey]);

  const [isSuccess, setIsSuccess] = useState(false);

  // Стейты для модалки брака
  const [isDefectModalOpen, setIsDefectModalOpen] = useState(false);
  const [defectData, setDefectData] = useState({
    flowerId: '',
    quantity: 1,
    image: '',
    comment: '',
  });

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
      getHint: (flower) => `${flower.price} ₽`,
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
    pageSize: SALES_PAGE_SIZE,
    resetKey: `${debouncedSearchQuery}|${selectedCategory}`,
  });

  const handleCardClick = useCallback((flower: FlowerType) => {
    const existingItem = cart.find((item) => item.flower.id === flower.id);

    if (existingItem) {
      setCart(cart.filter((item) => item.flower.id !== flower.id));
      return;
    }

    if ((inventory[flower.id] || 0) <= 0) {
      showToast('Этого товара нет в наличии!', 'error');
      return;
    }

    setCart([...cart, { flower, quantity: 1, customPrice: flower.price }]);
  }, [cart, setCart, inventory, showToast]);

  const handleQuickAdd = useCallback((flower: FlowerType, quantity: number) => {
    const stock = inventory[flower.id] || 0;
    if (stock <= 0) {
      showToast('Этого товара нет в наличии!', 'error');
      return;
    }

    const existingItem = cart.find((item) => item.flower.id === flower.id);
    const currentQuantity = existingItem?.quantity ?? 0;

    if (currentQuantity >= stock) {
      showToast('На складе недостаточно товара', 'error');
      return;
    }

    const nextQuantity = Math.min(stock, currentQuantity + quantity);

    if (existingItem) {
      setCart(cart.map((item) => {
        return item.flower.id === flower.id ? { ...item, quantity: nextQuantity } : item;
      }));
      return;
    }

    setCart([...cart, { flower, quantity: nextQuantity, customPrice: flower.price }]);
  }, [cart, setCart, inventory, showToast]);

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

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.customPrice * item.quantity, 0);
  }, [cart]);

  const cartTotal = useMemo(() => {
    return cart.reduce(
        (sum, item) =>
            sum + applyDiscountPercent(item.customPrice, discountPercent) * item.quantity,
        0,
    );
  }, [cart, discountPercent]);

  const cartDiscount = cartSubtotal - cartTotal;

  const cartCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  // Проведение продажи
  const handleCheckout = useCallback(() => {
    if (cart.length === 0) return;

    try {
      const stockDeltas: Record<string, number> = {};
      cart.forEach((item) => {
        stockDeltas[item.flower.id] = (stockDeltas[item.flower.id] ?? 0) - item.quantity;
      });
      inventoryService.updateStockBatch(stockDeltas);

      historyService.addRecord(
          'sale',
          cartTotal,
          cartCount,
          cart.map(i => ({
            id: i.flower.id,
            name: i.flower.name,
            quantity: i.quantity,
            price: applyDiscountPercent(i.customPrice, discountPercent),
            basePrice: i.customPrice,
            purchasePrice: i.flower.purchasePrice || 0,
            details: i.flower.description,
            typeId: i.flower.typeId
          })),
          discountPercent,
      );

      window.dispatchEvent(new Event('flowers-updated'));
      window.dispatchEvent(new Event('history-updated'));

      setCart([]);
      setDiscountPercent(0);
      localStorage.removeItem(cartStorageKey);
      localStorage.removeItem(discountStorageKey);

      setIsSuccess(true);
      showToast('Продажа успешно оформлена!', 'success');
      setTimeout(() => setIsSuccess(false), 3000);
    } catch (error) {
      console.error(error);
      showToast('Ошибка при оформлении продажи', 'error');
    }
  }, [
    cart,
    cartTotal,
    cartCount,
    discountPercent,
    setCart,
    setDiscountPercent,
    showToast,
    cartStorageKey,
    discountStorageKey,
  ]);

  // Сборка и продажа букета
  const handleQuickBouquetCheckout = () => {
    if (cart.length === 0) {
      showToast('Добавьте товары для сборки букета', 'error');
      return;
    }

    try {
      const stockDeltas: Record<string, number> = {};
      cart.forEach((item) => {
        stockDeltas[item.flower.id] = (stockDeltas[item.flower.id] ?? 0) - item.quantity;
      });
      inventoryService.updateStockBatch(stockDeltas);

      const compositionStr = cart.map(i => `${i.flower.name} (${i.quantity})`).join(', ');

      historyService.addRecord(
          'sale',
          cartTotal,
          cartCount,
          [{
            id: crypto.randomUUID(),
            name: 'Быстрый букет',
            quantity: 1,
            price: cartTotal,
            basePrice: cartSubtotal,
            details: compositionStr,
            typeId: BOUQUET_TYPE_ID
          }],
          discountPercent,
      );

      window.dispatchEvent(new Event('flowers-updated'));
      window.dispatchEvent(new Event('history-updated'));

      setCart([]);
      setDiscountPercent(0);
      localStorage.removeItem(cartStorageKey);
      localStorage.removeItem(discountStorageKey);

      setIsSuccess(true);
      showToast('Букет собран и успешно продан!', 'success');
      setTimeout(() => setIsSuccess(false), 3000);
    } catch (error) {
      console.error(error);
      showToast('Ошибка при сборке букета', 'error');
    }
  };

  // Оформление брака
  const handleDefectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!defectData.flowerId) {
      showToast('Выберите товар для списания', 'error');
      return;
    }

    inventoryService.updateStockBatch({ [defectData.flowerId]: -defectData.quantity });
    historyService.addRecord('defect', 0, defectData.quantity);

    window.dispatchEvent(new Event('flowers-updated'));
    window.dispatchEvent(new Event('history-updated'));

    setIsDefectModalOpen(false);
    setDefectData({ flowerId: '', quantity: 1, image: '', comment: '' });
    showToast('Брак успешно списан!', 'success');
  };

  const handleDeleteSale = () => {
    if (!pendingDeleteSale) return;

    try {
      if (!pendingDeleteSale.isArchived) {
        const deltas = calculateSaleInventoryDeltas(pendingDeleteSale.items ?? [], [], flowerIds);
        inventoryService.updateStockBatch(deltas);
      }
      historyService.deleteRecord(pendingDeleteSale.id);
      setPendingDeleteSale(null);
      showToast(
        pendingDeleteSale.isArchived
          ? 'Архивная продажа удалена'
          : 'Продажа удалена, остатки восстановлены',
        'success',
      );
    } catch (error) {
      console.error(error);
      showToast('Не удалось удалить продажу', 'error');
    }
  };

  const handleSaveSaleEdit = (
    recordId: string,
    items: OperationItem[],
    discountPercent: number,
  ) => {
    const currentSale = sales.find((record) => record.id === recordId);
    if (!currentSale) {
      setEditingSaleId(null);
      return;
    }

    try {
      if (!currentSale.isArchived) {
        const previousItems = currentSale.items ?? [];
        const deltas = calculateSaleInventoryDeltas(previousItems, items, flowerIds);
        inventoryService.updateStockBatch(deltas);
      }
      historyService.updateRecord(recordId, {
        items,
        ...calculateSaleTotals(items),
        discountPercent,
      });
      setEditingSaleId(null);
      showToast('Продажа обновлена', 'success');
    } catch (error) {
      console.error(error);
      showToast('Не удалось сохранить продажу', 'error');
    }
  };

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
              placeholder="Поиск товара..."
              ariaLabel="Поиск товара"
              tabIndex={-1}
            />
            <div className={styles['toolbar__actions']}>
              <button
                type="button"
                className={styles['history-btn']}
                onClick={() => setIsHistoryOpen(true)}
                tabIndex={-1}
              >
                <HistoryIcon size={16} /> История продаж
              </button>
              <ViewToggle value={viewMode} onChange={setViewMode} />
            </div>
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
                <SalesProductCard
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
                  По вашему запросу ничего не найдено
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
          <h2 className={styles['cart-title']}>Чек продажи</h2>

          {isSuccess && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '12px', backgroundColor: 'var(--badge-positive-bg)',
                color: 'var(--badge-positive-text)', borderRadius: 'var(--radius-md)', marginBottom: '16px'
              }}>
                <CheckCircle2 size={18} /> Операция успешно выполнена!
              </div>
          )}

          {cart.length === 0 && !isSuccess ? (
              <div className={styles['empty-cart']}>
                Нажмите на карточку товара, чтобы добавить его в чек.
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

                            <span>₽ × {item.quantity} = {applyDiscountPercent(item.customPrice, discountPercent) * item.quantity} ₽</span>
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
                                max={inventory[item.flower.id] || 0}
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

                <div className={styles['cart-discount']}>
                  <span className={styles['cart-discount__label']}>Скидка на чек</span>
                  <div className={styles['cart-discount__options']}>
                    <button
                        type="button"
                        className={`${styles['cart-discount__btn']} ${discountPercent === 0 ? styles['cart-discount__btn--active'] : ''}`}
                        aria-pressed={discountPercent === 0}
                        aria-label="Без скидки"
                        title="Без скидки"
                        onClick={() => setDiscountPercent(0)}
                        tabIndex={-1}
                    >
                      Без скидки
                    </button>
                    {SALE_DISCOUNT_PERCENTS.map((percent) => {
                      const isActive = discountPercent === percent;

                      return (
                          <button
                              key={percent}
                              type="button"
                              className={`${styles['cart-discount__btn']} ${isActive ? styles['cart-discount__btn--active'] : ''}`}
                              aria-pressed={isActive}
                              aria-label={`Скидка ${percent}%`}
                              title={`Применить скидку ${percent}%`}
                              onClick={() => setDiscountPercent(percent)}
                              tabIndex={-1}
                          >
                            {percent}%
                          </button>
                      );
                    })}
                  </div>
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
                  <div className={styles['cart-summary__row']}>
                    <span>Сумма:</span>
                    <span>{cartSubtotal.toLocaleString('ru-RU')} ₽</span>
                  </div>
                  {discountPercent > 0 && (
                      <div className={`${styles['cart-summary__row']} ${styles['cart-summary__discount']}`}>
                        <span>Скидка {discountPercent}%:</span>
                        <span>−{cartDiscount.toLocaleString('ru-RU')} ₽</span>
                      </div>
                  )}
                  <div className={`${styles['cart-summary__row']} ${styles['cart-summary__total']}`}>
                    <span>Итого:</span>
                    <span>{cartTotal.toLocaleString('ru-RU')} ₽</span>
                  </div>
                </div>

                <div className={styles['cart-actions']}>
                  <button className={`${styles['btn-sell']} btn-checkout`} onClick={handleCheckout}>
                    <ShoppingBag size={18} /> Оформить продажу
                  </button>

                  <button
                      className={styles['btn-bouquet']}
                      onClick={handleQuickBouquetCheckout}
                      type="button"
                      tabIndex={-1}
                  >
                    <Flower2 size={18} /> Собрать букет
                  </button>

                  <button
                      className={styles['btn-defect']}
                      onClick={() => setIsDefectModalOpen(true)}
                      type="button"
                      tabIndex={-1}
                  >
                    <AlertTriangle size={18} /> Оформить брак
                  </button>
                </div>
              </>
          )}
        </div>

        {/* Модалка Брака */}
        <Modal isOpen={isDefectModalOpen} onClose={() => setIsDefectModalOpen(false)} title="Оформление брака">
          {/* Оборачиваем в форму для отправки по Enter */}
          <form onSubmit={handleDefectSubmit} className={styles['form-grid']}>
            <div className={styles['select-group']}>
              <label className={styles['select-label']}>Выберите товар</label>
              <select className={styles['select-field']} value={defectData.flowerId} onChange={(e) => setDefectData({ ...defectData, flowerId: e.target.value })} required>
                <option value="" disabled>Выберите из ассортимента</option>
                {flowers.map((f: FlowerType) => (
                    <option key={f.id} value={f.id}>{f.name} (остаток: {inventory[f.id] || 0})</option>
                ))}
              </select>
            </div>
            <Input label="Количество брака" id="defect-quantity" type="number" min="1" required value={defectData.quantity} onChange={(e) => setDefectData({ ...defectData, quantity: Number(e.target.value) })} />
            <FileInput label="Фото брака" onChange={(base64) => setDefectData({ ...defectData, image: base64 })} />
            <Input label="Комментарий" id="defect-comment" value={defectData.comment} onChange={(e) => setDefectData({ ...defectData, comment: e.target.value })} />
            <div className={styles['form-actions']}>
              <button type="button" className={styles['btn-cancel']} onClick={() => setIsDefectModalOpen(false)}>Отмена</button>
              <button type="submit" className={styles['btn-submit']} style={{ backgroundColor: '#ef4444' }}>Списать брак</button>
            </div>
          </form>
        </Modal>

        <SalesHistoryModal
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          sales={sales}
          flowers={flowers}
          onEdit={(record) => {
            setIsHistoryOpen(false);
            setEditingSaleId(record.id);
          }}
          onDelete={(record) => setPendingDeleteSale(record)}
        />

        {editingSale && (
          <SaleEditModal
            record={editingSale}
            flowers={flowers}
            onClose={() => setEditingSaleId(null)}
            onSave={handleSaveSaleEdit}
          />
        )}

        <ConfirmDialog
          isOpen={pendingDeleteSale !== null}
          title="Удалить продажу?"
          description={
            pendingDeleteSale
              ? `Продажа от ${
                pendingDeleteSale.isArchived
                  ? formatDate(pendingDeleteSale.date)
                  : formatDateTime(pendingDeleteSale.date)
              } на сумму ${formatMoney(pendingDeleteSale.amount)} ${
                pendingDeleteSale.isArchived
                  ? 'будет удалена. Остатки склада не изменятся.'
                  : 'будет удалена, а остатки товаров восстановлены.'
              }`
              : undefined
          }
          confirmLabel="Удалить"
          onConfirm={handleDeleteSale}
          onCancel={() => setPendingDeleteSale(null)}
        />
      </div>
  );
}