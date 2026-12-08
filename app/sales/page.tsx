'use client';

import { useState, useMemo, useCallback, useSyncExternalStore, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Search, ShoppingBag, X, CheckCircle2, AlertTriangle, Star, Flower2 } from 'lucide-react';
import { Flower as FlowerType } from '../../lib/types';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { inventoryService, subscribeToInventory } from '../../lib/services/inventory';
import { typeService, subscribeToTypes } from '../../lib/services/types';
import { historyService } from '../../lib/services/history';
import { favoritesService, subscribeToFavorites } from '../../lib/services/favorites';
import { usePersistentCart } from '../../lib/hooks/usePersistentCart';
import { useToast } from '../../providers/ToastProvider';
import { Counter } from '../../components/ui/Counter/Counter';
import { Modal } from '../../components/ui/Modal/Modal';
import { Input } from '../../components/ui/Input/Input';
import { FileInput } from '../../components/ui/FileInput/FileInput';
import styles from './page.module.css';

const EMPTY_ARRAY: any[] = [];
const EMPTY_INVENTORY = {};

export default function SalesPage() {
  const flowers = useSyncExternalStore(subscribeToFlowers, () => flowerService.getFlowers(), () => EMPTY_ARRAY);
  const types = useSyncExternalStore(subscribeToTypes, () => typeService.getTypes(), () => EMPTY_ARRAY);
  const favorites = useSyncExternalStore(subscribeToFavorites, () => favoritesService.getFavorites(), () => EMPTY_ARRAY);
  const inventory = useSyncExternalStore(subscribeToInventory, () => inventoryService.getInventory(), () => EMPTY_INVENTORY);

  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const { cart, setCart, isHydrated } = usePersistentCart('sales-cart', flowers);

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
      if ((inventory[flower.id] || 0) <= 0) {
        showToast('Этого товара нет в наличии!', 'error');
        return;
      }
      setCart([...cart, { flower, quantity: 1, customPrice: flower.price }]);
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

  // Проведение продажи
  const handleCheckout = useCallback(() => {
    if (cart.length === 0) return;

    try {
      cart.forEach(item => {
        inventoryService.updateStock(item.flower.id, -item.quantity);
      });

      historyService.addRecord(
          'sale',
          cartTotal,
          cartCount,
          cart.map(i => ({
            id: i.flower.id,
            name: i.flower.name,
            quantity: i.quantity,
            price: i.customPrice,
            purchasePrice: i.flower.purchasePrice || 0,
            details: i.flower.description,
            typeId: i.flower.typeId
          }))
      );

      window.dispatchEvent(new Event('flowers-updated'));
      window.dispatchEvent(new Event('history-updated'));

      setCart([]);
      localStorage.removeItem('sales-cart');

      setIsSuccess(true);
      showToast('Продажа успешно оформлена!', 'success');
      setTimeout(() => setIsSuccess(false), 3000);
    } catch (error) {
      console.error(error);
      showToast('Ошибка при оформлении продажи', 'error');
    }
  }, [cart, cartTotal, cartCount, setCart, showToast]);

  // Сборка и продажа букета
  const handleQuickBouquetCheckout = () => {
    if (cart.length === 0) {
      showToast('Добавьте товары для сборки букета', 'error');
      return;
    }

    try {
      cart.forEach(item => {
        inventoryService.updateStock(item.flower.id, -item.quantity);
      });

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
            details: compositionStr,
            typeId: 't-bouquet'
          }]
      );

      window.dispatchEvent(new Event('flowers-updated'));
      window.dispatchEvent(new Event('history-updated'));

      setCart([]);
      localStorage.removeItem('sales-cart');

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

    inventoryService.updateStock(defectData.flowerId, -defectData.quantity);
    historyService.addRecord('defect', 0, defectData.quantity);

    window.dispatchEvent(new Event('flowers-updated'));
    window.dispatchEvent(new Event('history-updated'));

    setIsDefectModalOpen(false);
    setDefectData({ flowerId: '', quantity: 1, image: '', comment: '' });
    showToast('Брак успешно списан!', 'success');
  };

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
                placeholder="Поиск товара..."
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
              const stock = inventory[flower.id] || 0;
              const isOutOfStock = stock <= 0;

              return (
                  <div
                      key={flower.id}
                      className={`${styles['flower-card']} ${isSelected ? styles['flower-card--selected'] : ''}`}
                      onClick={() => handleCardClick(flower)}
                      tabIndex={-1}
                      style={{
                        opacity: isOutOfStock ? 0.5 : 1,
                        cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                        userSelect: 'none'
                      }}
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
                      <div className={styles['flower-card__price']}>{flower.price} ₽ / шт.</div>
                      <div className={styles['flower-card__stock']} style={{ color: isOutOfStock ? '#ef4444' : 'inherit' }}>
                        {isOutOfStock ? 'Нет в наличии' : `На складе: ${stock} шт.`}
                      </div>
                    </div>
                  </div>
              );
            })}
            {filteredAndSortedFlowers.length === 0 && (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)', padding: '32px' }}>
                  По вашему запросу ничего не найдено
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
      </div>
  );
}