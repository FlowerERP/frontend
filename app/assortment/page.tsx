'use client';

import { memo, useState, useSyncExternalStore, useCallback, useRef, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Flower as FlowerIcon, Plus, Trash2, Tag, Flower2, X } from 'lucide-react';
import { Flower as FlowerType, ProductType } from '../../lib/types';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { bouquetService } from '../../lib/services/bouquets';
import { typeService, subscribeToTypes, BOUQUET_TYPE_ID, isBouquetType, isFavoritesTypeId, isSystemTypeId } from '../../lib/services/types';
import { getStoreStorageKey } from '../../lib/services/store-scope';
import { useFavorites } from '../../lib/hooks/useFavorites';
import { useDebouncedValue } from '../../lib/hooks/useDebouncedValue';
import { useIncrementalList } from '../../lib/hooks/useIncrementalList';
import { usePersistentViewMode } from '../../lib/hooks/usePersistentViewMode';
import { matchesTypeFilter } from '../../lib/utils/product-filter';
import { buildProductSuggestions, matchesProductSearch } from '../../lib/utils/product-search';
import { useToast } from '../../providers/ToastProvider';
import { Modal } from '../../components/ui/Modal/Modal';
import { Input } from '../../components/ui/Input/Input';
import { Select } from '../../components/ui/Select/Select';
import { FileInput } from '../../components/ui/FileInput/FileInput';
import { Counter } from '../../components/ui/Counter/Counter';
import { TypeManagerModal } from '../../components/ui/TypeManagerModal/TypeManagerModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog/ConfirmDialog';
import { FavoriteButton } from '../../components/ui/FavoriteButton/FavoriteButton';
import { SearchInput } from '../../components/ui/SearchInput/SearchInput';
import { ViewToggle } from '../../components/ui/ViewToggle/ViewToggle';
import { ListFooter } from '../../components/ui/ListFooter/ListFooter';
import styles from './page.module.css';

const EMPTY_FLOWERS: FlowerType[] = [];
const EMPTY_TYPES: ProductType[] = [];
const ASSORTMENT_PAGE_SIZE = 30;
const BOUQUET_CATALOG_PAGE_SIZE = 20;

interface AssortmentProductCardProps {
  flower: FlowerType;
  typeName: string;
  isFavorite: boolean;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

const AssortmentProductCard = memo(({
  flower,
  typeName,
  isFavorite,
  onOpen,
  onDelete,
  onToggleFavorite,
}: AssortmentProductCardProps) => {
  return (
    <div
      className={styles['product-card']}
      onClick={() => onOpen(flower.id)}
      role="button"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpen(flower.id);
      }}
    >
      <div className={styles['product-card__image']}>
        <Image
          src={flower.image}
          alt={flower.name}
          fill
          sizes="(max-width: 768px) 50vw, 240px"
          style={{ objectFit: 'cover' }}
          unoptimized={flower.image.startsWith('data:')}
        />
        <FavoriteButton
          isFavorite={isFavorite}
          onToggle={() => onToggleFavorite(flower.id)}
          className={styles['product-card__favorite']}
        />
      </div>
      <div className={styles['product-card__body']}>
        <div className={styles['product-card__header']}>
          <div className={styles['product-card__name']}>{flower.name}</div>
          <button
            type="button"
            className={`${styles['action-btn']} ${styles['action-btn--danger']}`}
            onClick={(event) => {
              event.stopPropagation();
              onDelete(flower.id);
            }}
            title="Удалить"
            aria-label={`Удалить ${flower.name}`}
            tabIndex={-1}
          >
            <Trash2 size={16} />
          </button>
        </div>
        <div className={styles['product-card__desc']}>
          {flower.description || 'Без описания'}
        </div>
        <span className={styles['product-card__type']}>{typeName}</span>
        <div className={styles['product-card__prices']}>
          <span>Закупка: {flower.purchasePrice || 0} ₽</span>
          <span className={styles['product-card__price']}>{flower.price} ₽</span>
        </div>
      </div>
    </div>
  );
});
AssortmentProductCard.displayName = 'AssortmentProductCard';

export default function AssortmentPage() {
  const flowers = useSyncExternalStore(subscribeToFlowers, () => flowerService.getFlowers(), () => EMPTY_FLOWERS);
  const types = useSyncExternalStore(subscribeToTypes, () => typeService.getTypes(), () => EMPTY_TYPES);
  const { favorites, toggleFavorite } = useFavorites();
  const { showToast } = useToast();
  const router = useRouter();

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isTypeManagerOpen, setIsTypeManagerOpen] = useState(false);
  const [isBouquetModalOpen, setIsBouquetModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 200);
  const [selectedTypeId, setSelectedTypeId] = useState('all');
  const [bouquetSearch, setBouquetSearch] = useState('');
  const debouncedBouquetSearch = useDebouncedValue(bouquetSearch, 200);
  const [bouquetTypeId, setBouquetTypeId] = useState('all');
  const [viewMode, setViewMode] = usePersistentViewMode(
    getStoreStorageKey('assortment-view'),
    'list',
  );

  const [pendingDeleteTypeId, setPendingDeleteTypeId] = useState<string | null>(null);
  const [pendingDeleteProductId, setPendingDeleteProductId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '', price: '', purchasePrice: '', description: '', image: '', typeId: '',
  });

  const [bouquetName, setBouquetName] = useState('');
  const [bouquetPrice, setBouquetPrice] = useState('');
  const [bouquetDescription, setBouquetDescription] = useState('');
  const [bouquetImage, setBouquetImage] = useState('');
  const [bouquetItems, setBouquetItems] = useState<{ flower: FlowerType; quantity: number }[]>([]);

  const headerActionsRef = useRef<HTMLDivElement>(null);

  const activeTypeId = types.some((type) => type.id === selectedTypeId) ? selectedTypeId : 'all';

  const typeById = useMemo(
    () => new Map(types.map((type) => [type.id, type.name])),
    [types],
  );

  const typeFlowers = useMemo(() => {
    return flowers.filter((flower) =>
      matchesTypeFilter(flower, activeTypeId, favorites),
    );
  }, [flowers, activeTypeId, favorites]);

  const filteredFlowers = useMemo(() => {
    return typeFlowers.filter((flower) =>
      matchesProductSearch(flower.name, debouncedSearchQuery),
    );
  }, [typeFlowers, debouncedSearchQuery]);

  const searchSuggestions = useMemo(() => {
    return buildProductSuggestions(typeFlowers, debouncedSearchQuery, {
      limit: 8,
      getHint: (flower) => typeById.get(flower.typeId) ?? 'Без типа',
    });
  }, [typeFlowers, debouncedSearchQuery, typeById]);

  const {
    visibleItems,
    hasMore,
    loadMore,
    sentinelRef,
    total,
    visibleCount,
  } = useIncrementalList(filteredFlowers, {
    pageSize: ASSORTMENT_PAGE_SIZE,
    resetKey: `${debouncedSearchQuery}|${activeTypeId}`,
  });

  const bouquetTypeIds = useMemo(
    () => new Set(types.filter(isBouquetType).map((type) => type.id)),
    [types],
  );

  const defaultBouquetType =
    types.find((type) => type.id === BOUQUET_TYPE_ID) ?? types.find(isBouquetType);
  const defaultBouquetTypeId = defaultBouquetType?.id ?? '';
  const defaultBouquetTypeName = defaultBouquetType?.name ?? 'Букет';

  const bouquetActiveTypeId = types.some((type) => type.id === bouquetTypeId && !bouquetTypeIds.has(type.id))
    ? bouquetTypeId
    : 'all';

  const catalogTypes = types.filter((type) => !bouquetTypeIds.has(type.id));
  const pendingDeleteProduct =
    flowers.find((flower) => flower.id === pendingDeleteProductId) ?? null;

  const bouquetBaseFlowers = useMemo(() => {
    return flowers.filter((flower) => {
      if (bouquetTypeIds.has(flower.typeId)) return false;

      return matchesTypeFilter(flower, bouquetActiveTypeId, favorites);
    });
  }, [flowers, bouquetTypeIds, bouquetActiveTypeId, favorites]);

  const bouquetCatalog = useMemo(() => {
    return bouquetBaseFlowers.filter((flower) =>
      matchesProductSearch(flower.name, debouncedBouquetSearch),
    );
  }, [bouquetBaseFlowers, debouncedBouquetSearch]);

  const bouquetSearchSuggestions = useMemo(() => {
    return buildProductSuggestions(bouquetBaseFlowers, debouncedBouquetSearch, {
      limit: 6,
      getHint: (flower) => typeById.get(flower.typeId) ?? 'Без типа',
    });
  }, [bouquetBaseFlowers, debouncedBouquetSearch, typeById]);

  const bouquetList = useIncrementalList(bouquetCatalog, {
    pageSize: BOUQUET_CATALOG_PAGE_SIZE,
    resetKey: `${debouncedBouquetSearch}|${bouquetActiveTypeId}`,
  });

  const handleOpenProduct = useCallback((id: string) => {
    router.push(`/assortment/${id}`);
  }, [router]);

  // Ловушка фокуса для главных кнопок
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (
        isProductModalOpen ||
        isTypeManagerOpen ||
        isBouquetModalOpen ||
        pendingDeleteTypeId ||
        pendingDeleteProductId
      ) {
        return;
      }

      if (e.key === 'Tab' && headerActionsRef.current) {
        if (!headerActionsRef.current.contains(document.activeElement)) {
          e.preventDefault();
          const firstBtn = headerActionsRef.current.querySelector('button');
          if (firstBtn) (firstBtn as HTMLElement).focus();
        }
      }
    };

    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    isProductModalOpen,
    isTypeManagerOpen,
    isBouquetModalOpen,
    pendingDeleteTypeId,
    pendingDeleteProductId,
  ]);

  const handleCloseProductModal = useCallback(() => {
    setIsProductModalOpen(false);
    setFormData({ name: '', price: '', purchasePrice: '', description: '', image: '', typeId: '' });
  }, []);

  const handleCloseTypeManager = useCallback(() => setIsTypeManagerOpen(false), []);
  const handleCloseBouquetModal = useCallback(() => setIsBouquetModalOpen(false), []);

  // --- Логика для ТИПОВ ---
  const handleAddType = (name: string) => {
    typeService.addType(name);
    window.dispatchEvent(new Event('types-updated'));
    showToast('Тип продукта создан', 'success');
  };

  const handleUpdateType = (id: string, name: string) => {
    if (isSystemTypeId(id)) return;
    typeService.updateType(id, name);
    window.dispatchEvent(new Event('types-updated'));
    showToast('Тип продукта обновлен', 'success');
  };

  const handleDeleteType = (id: string) => {
    if (isSystemTypeId(id)) return;
    setPendingDeleteTypeId(id);
  };

  const confirmDeleteType = () => {
    if (!pendingDeleteTypeId) return;

    typeService.deleteType(pendingDeleteTypeId);
    flowerService.clearTypeFromFlowers(pendingDeleteTypeId);
    window.dispatchEvent(new Event('types-updated'));
    window.dispatchEvent(new Event('flowers-updated'));
    showToast('Тип удален', 'info');
    setPendingDeleteTypeId(null);
  };

  // --- Логика для ТОВАРОВ ---
  const handleOpenCreateProduct = () => {
    setFormData({ name: '', price: '', purchasePrice: '', description: '', image: '', typeId: '' });
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();

    // Валидация
    if (!formData.typeId) {
      showToast('Выберите тип продукта', 'error');
      return;
    }
    if (!formData.name.trim()) {
      showToast('Введите наименование', 'error');
      return;
    }
    if (!formData.price || Number(formData.price) <= 0) {
      showToast('Укажите корректную цену продажи', 'error');
      return;
    }

    try {
      const purchasePrice = formData.purchasePrice ? Number(formData.purchasePrice) : 0;
      const price = Number(formData.price);
      const image = formData.image || 'https://via.placeholder.com/150';

      flowerService.addFlower({
        name: formData.name.trim(),
        price,
        purchasePrice,
        image,
        description: formData.description,
        typeId: formData.typeId,
      });
      showToast('Товар успешно добавлен', 'success');

      window.dispatchEvent(new Event('flowers-updated'));
      handleCloseProductModal();
    } catch (error) {
      console.error('Ошибка сохранения товара:', error);
      showToast('Ошибка при сохранении товара', 'error');
    }
  };

  const handleDeleteProduct = (id: string) => {
    setPendingDeleteProductId(id);
  };

  const confirmDeleteProduct = () => {
    if (!pendingDeleteProductId) return;

    flowerService.deleteFlower(pendingDeleteProductId);
    window.dispatchEvent(new Event('flowers-updated'));
    showToast('Товар удален', 'info');
    setPendingDeleteProductId(null);
  };

  // --- Логика для БУКЕТОВ ---
  const handleAddFlowerToBouquet = (flower: FlowerType) => {
    if (bouquetTypeIds.has(flower.typeId)) return;
    if (bouquetItems.find(i => i.flower.id === flower.id)) return;
    setBouquetItems([...bouquetItems, { flower, quantity: 1 }]);
  };

  const handleBouquetQuantityChange = (id: string, quantity: number) => {
    setBouquetItems(bouquetItems.map(i => i.flower.id === id ? { ...i, quantity } : i));
  };

  const handleRemoveFromBouquet = (id: string) => {
    setBouquetItems(bouquetItems.filter(i => i.flower.id !== id));
  };

  const handleSaveBouquet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!defaultBouquetTypeId) {
      showToast('Тип «Букет» недоступен', 'error');
      return;
    }
    if (bouquetItems.length === 0) {
      showToast('Букет не может быть пустым. Добавьте хотя бы один цветок.', 'error');
      return;
    }

    const defaultImage = 'https://via.placeholder.com/300?text=Нет+фото';
    const finalImage = bouquetImage || defaultImage;

    bouquetService.addBouquet({
      name: bouquetName,
      price: Number(bouquetPrice),
      description: bouquetDescription,
      image: finalImage,
      composition: bouquetItems.map(i => ({ flowerId: i.flower.id, quantity: i.quantity })),
    });

    flowerService.addFlower({
      name: bouquetName,
      price: Number(bouquetPrice),
      purchasePrice: 0,
      image: finalImage,
      description: bouquetDescription || 'Готовый букет',
      typeId: defaultBouquetTypeId,
    });

    window.dispatchEvent(new Event('bouquets-updated'));
    window.dispatchEvent(new Event('flowers-updated'));

    setBouquetName('');
    setBouquetPrice('');
    setBouquetDescription('');
    setBouquetImage('');
    setBouquetItems([]);
    handleCloseBouquetModal();
    showToast('Букет успешно создан!', 'success');
  };

  return (
      <div>
        <div className={styles['page-header']}>
          <h1 className={styles.title}><FlowerIcon size={24} /> Ассортимент</h1>

          <div className={styles['page-actions']} ref={headerActionsRef}>

            <button
                className={`${styles['add-button']} ${styles['add-button--secondary']}`}
                onClick={() => setIsTypeManagerOpen(true)}
            >
              <Tag size={18} /> Управление типами
            </button>

            <button
                className={`${styles['add-button']} ${styles['add-button--secondary']}`}
                onClick={() => {
                  setBouquetSearch('');
                  setBouquetTypeId('all');
                  setIsBouquetModalOpen(true);
                }}
            >
              <Flower2 size={18} /> Создать букет
            </button>

            <button className={styles['add-button']} onClick={handleOpenCreateProduct}>
              <Plus size={18} /> Добавить товар
            </button>
          </div>
        </div>

        <div className={styles.toolbar}>
          <div className={styles['toolbar__row']}>
            <SearchInput
              className={styles['toolbar__search']}
              value={searchQuery}
              onChange={setSearchQuery}
              suggestions={searchSuggestions}
              placeholder="Поиск по названию..."
              ariaLabel="Поиск по названию"
            />
            <ViewToggle value={viewMode} onChange={setViewMode} />
          </div>

          <div className={styles['category-tabs']} role="tablist" aria-label="Фильтр по типу">
            <button
              type="button"
              role="tab"
              aria-selected={activeTypeId === 'all'}
              className={`${styles['category-tab']} ${activeTypeId === 'all' ? styles['category-tab--active'] : ''}`}
              onClick={() => setSelectedTypeId('all')}
            >
              Все
            </button>
            {types.map((type) => (
              <button
                key={type.id}
                type="button"
                role="tab"
                aria-selected={activeTypeId === type.id}
                className={`${styles['category-tab']} ${activeTypeId === type.id ? styles['category-tab--active'] : ''}`}
                onClick={() => setSelectedTypeId(type.id)}
              >
                {type.name}
              </button>
            ))}
          </div>
        </div>

        {viewMode === 'list' ? (
          <div className={styles['table-container']}>
            <table className={styles.table}>
              <thead>
              <tr>
                <th>Наименование</th>
                <th>Тип</th>
                <th>Закупка</th>
                <th>Продажа</th>
                <th style={{ width: '132px', textAlign: 'right' }}>Действия</th>
              </tr>
              </thead>
              <tbody>
              {visibleItems.map((flower) => {
                const typeName = typeById.get(flower.typeId) ?? 'Без типа';
                return (
                    <tr
                        key={flower.id}
                        className={styles['table__row--clickable']}
                        onClick={() => router.push(`/assortment/${flower.id}`)}
                    >
                      <td>
                        <Link
                            href={`/assortment/${flower.id}`}
                            className={styles['flower-cell']}
                            onClick={(event) => event.stopPropagation()}
                        >
                          <div style={{ position: 'relative', width: 36, height: 36, flexShrink: 0 }}>
                            <Image src={flower.image} alt={flower.name} fill sizes="36px" style={{ objectFit: 'cover', borderRadius: '8px' }} unoptimized={flower.image.startsWith('data:')} />
                          </div>
                          <div>
                            <div className={styles['flower-name']}>{flower.name}</div>
                            <div className={styles['flower-desc']}>{flower.description}</div>
                          </div>
                        </Link>
                      </td>
                      <td>
                      <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '12px', backgroundColor: 'var(--bg-main)', color: 'var(--text-muted)' }}>
                        {typeName}
                      </span>
                      </td>
                      <td>{flower.purchasePrice || 0} ₽</td>
                      <td style={{ fontWeight: 600 }}>{flower.price} ₽</td>
                      <td style={{ textAlign: 'right' }} onClick={(event) => event.stopPropagation()}>
                        <FavoriteButton
                            size="sm"
                            isFavorite={favorites.includes(flower.id)}
                            onToggle={() => toggleFavorite(flower.id)}
                        />
                        <button
                            className={styles['action-btn']}
                            onClick={() => handleDeleteProduct(flower.id)}
                            title="Удалить"
                            tabIndex={-1}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                );
              })}
              {filteredFlowers.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      {flowers.length === 0
                        ? 'В ассортименте пока нет товаров'
                        : 'Ничего не найдено. Измените поиск или тип'}
                    </td>
                  </tr>
              )}
              {hasMore && (
                  <tr>
                    <td colSpan={5}>
                      <ListFooter
                        sentinelRef={sentinelRef}
                        hasMore={hasMore}
                        onShowMore={loadMore}
                        visibleCount={visibleCount}
                        total={total}
                      />
                    </td>
                  </tr>
              )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={styles['product-cards']}>
            {visibleItems.map((flower) => (
              <AssortmentProductCard
                key={flower.id}
                flower={flower}
                typeName={typeById.get(flower.typeId) ?? 'Без типа'}
                isFavorite={favorites.includes(flower.id)}
                onOpen={handleOpenProduct}
                onDelete={handleDeleteProduct}
                onToggleFavorite={toggleFavorite}
              />
            ))}
            {filteredFlowers.length === 0 && (
              <div className={styles['empty-results']}>
                {flowers.length === 0
                  ? 'В ассортименте пока нет товаров'
                  : 'Ничего не найдено. Измените поиск или тип'}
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
        )}

        <TypeManagerModal
            isOpen={isTypeManagerOpen}
            onClose={handleCloseTypeManager}
            types={types}
            onAdd={handleAddType}
            onUpdate={handleUpdateType}
            onDelete={handleDeleteType}
        />

        {/* Модалка товара */}
        <Modal
            isOpen={isProductModalOpen}
            onClose={handleCloseProductModal}
            title="Новый товар"
        >
          <form onSubmit={handleSaveProduct} className={styles['form-grid']}>
            <Input label="Наименование" id="name" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />

            <Select
                label="Тип продукта" id="type"
                placeholder="Выберите тип"
                options={types
                  .filter((t) => !isFavoritesTypeId(t.id))
                  .map(t => ({
                    value: t.id,
                    label: t.name,
                    disabled: t.id === BOUQUET_TYPE_ID && formData.typeId !== BOUQUET_TYPE_ID,
                  }))}
                value={formData.typeId}
                disabled={formData.typeId === BOUQUET_TYPE_ID}
                onChange={(e) => setFormData({ ...formData, typeId: e.target.value })}
            />

            <div className={styles['form-row']}>
              <Input label="Цена закупки (₽)" id="purchasePrice" type="number" value={formData.purchasePrice} onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })} />
              <Input label="Цена продажи (₽)" id="price" type="number" required value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} />
            </div>

            <FileInput
                label="Фото товара"
                onChange={(base64) => setFormData({ ...formData, image: base64 })}
            />

            <Input label="Описание" id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />

            <div className={styles['form-actions']}>
              <button type="button" className={styles['btn-cancel']} onClick={handleCloseProductModal}>Отмена</button>
              <button type="submit" className={styles['btn-submit']}>
                Создать
              </button>
            </div>
          </form>
        </Modal>

        {/* Модалка букета */}
        <Modal isOpen={isBouquetModalOpen} onClose={handleCloseBouquetModal} title="Создание букета" size="xl">
          <form onSubmit={handleSaveBouquet} className={styles['bouquet-form']}>
            <div className={styles['bouquet-form__main']}>
              <Input label="Название букета" id="bouquetName" required value={bouquetName} onChange={(e) => setBouquetName(e.target.value)} />
              <Select
                label="Тип продукта"
                id="bouquetType"
                options={defaultBouquetTypeId
                  ? [{ value: defaultBouquetTypeId, label: defaultBouquetTypeName }]
                  : []}
                placeholder={defaultBouquetTypeId ? undefined : defaultBouquetTypeName}
                value={defaultBouquetTypeId}
                disabled
              />
              <Input label="Цена продажи (₽)" id="bouquetPrice" type="number" required value={bouquetPrice} onChange={(e) => setBouquetPrice(e.target.value)} />
              <Input label="Описание" id="bouquetDescription" value={bouquetDescription} onChange={(e) => setBouquetDescription(e.target.value)} />

              <FileInput
                  label="Фото готового букета"
                  onChange={(base64) => setBouquetImage(base64)}
              />

              <div className={styles['bouquet-composition']}>
                <label className={styles['bouquet-composition__label']}>Состав букета</label>
                <div className={styles['bouquet-composition__list']}>
                  {bouquetItems.map((item) => (
                      <div key={item.flower.id} className={styles['bouquet-composition__item']}>
                        <div className={styles['bouquet-composition__info']}>
                          <div className={styles['bouquet-thumb']}>
                            <Image src={item.flower.image} alt={item.flower.name} fill style={{ objectFit: 'cover', borderRadius: '4px' }} unoptimized />
                          </div>
                          <span>{item.flower.name}</span>
                        </div>
                        <div className={styles['bouquet-composition__controls']}>
                          <Counter value={item.quantity} onChange={(val) => handleBouquetQuantityChange(item.flower.id, val)} />
                          <button
                              type="button"
                              onClick={() => handleRemoveFromBouquet(item.flower.id)}
                              style={{ color: 'var(--text-muted)' }}
                              tabIndex={-1}
                              aria-label={`Убрать ${item.flower.name}`}
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>
                  ))}
                  {bouquetItems.length === 0 && (
                      <div className={styles['bouquet-empty']}>Выберите цветы и упаковку справа</div>
                  )}
                </div>
              </div>

              <div className={styles['form-actions']}>
                <button type="button" className={styles['btn-cancel']} onClick={handleCloseBouquetModal}>Отмена</button>
                <button type="submit" className={styles['btn-submit']}>Сохранить букет</button>
              </div>
            </div>

            <div className={styles['bouquet-catalog']}>
              <SearchInput
                value={bouquetSearch}
                onChange={setBouquetSearch}
                suggestions={bouquetSearchSuggestions}
                placeholder="Поиск цветка или упаковки..."
                ariaLabel="Поиск цветка или упаковки"
              />

              <div className={styles['category-tabs']} role="tablist" aria-label="Фильтр состава по типу">
                <button
                  type="button"
                  role="tab"
                  aria-selected={bouquetActiveTypeId === 'all'}
                  className={`${styles['category-tab']} ${bouquetActiveTypeId === 'all' ? styles['category-tab--active'] : ''}`}
                  onClick={() => setBouquetTypeId('all')}
                >
                  Все
                </button>
                {catalogTypes.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    role="tab"
                    aria-selected={bouquetActiveTypeId === type.id}
                    className={`${styles['category-tab']} ${bouquetActiveTypeId === type.id ? styles['category-tab--active'] : ''}`}
                    onClick={() => setBouquetTypeId(type.id)}
                  >
                    {type.name}
                  </button>
                ))}
              </div>

              <div className={styles['bouquet-catalog__list']}>
                {bouquetList.visibleItems.map((flower) => {
                  const added = bouquetItems.some((item) => item.flower.id === flower.id);
                  const typeName = typeById.get(flower.typeId);

                  return (
                    <div
                      key={flower.id}
                      className={`${styles['bouquet-catalog__item']} ${added ? styles['bouquet-catalog__item--added'] : ''}`}
                    >
                      <button
                        type="button"
                        className={styles['bouquet-catalog__main']}
                        onClick={() => handleAddFlowerToBouquet(flower)}
                        disabled={added}
                      >
                        <div className={styles['bouquet-thumb']}>
                          <Image src={flower.image} alt="" fill style={{ objectFit: 'cover', borderRadius: '4px' }} unoptimized />
                        </div>
                        <span className={styles['bouquet-catalog__name']}>
                          {flower.name}
                          {typeName && <span className={styles['bouquet-catalog__type']}>{typeName}</span>}
                        </span>
                        <span className={styles['bouquet-catalog__price']}>{added ? 'Добавлено' : `${flower.price} ₽`}</span>
                      </button>
                      <FavoriteButton
                        size="sm"
                        isFavorite={favorites.includes(flower.id)}
                        onToggle={() => toggleFavorite(flower.id)}
                      />
                    </div>
                  );
                })}
                {bouquetCatalog.length === 0 && (
                  <div className={styles['bouquet-empty']}>Ничего не найдено</div>
                )}
                <ListFooter
                  sentinelRef={bouquetList.sentinelRef}
                  hasMore={bouquetList.hasMore}
                  onShowMore={bouquetList.loadMore}
                  visibleCount={bouquetList.visibleCount}
                  total={bouquetList.total}
                />
              </div>
            </div>
          </form>
        </Modal>

        <ConfirmDialog
          isOpen={pendingDeleteTypeId !== null}
          title="Удалить тип товара?"
          description="Все товары этого типа станут «Без типа». Действие нельзя отменить."
          confirmLabel="Удалить"
          onConfirm={confirmDeleteType}
          onCancel={() => setPendingDeleteTypeId(null)}
        />

        <ConfirmDialog
          isOpen={pendingDeleteProductId !== null}
          title="Удалить товар?"
          description={
            pendingDeleteProduct
              ? `Товар «${pendingDeleteProduct.name}» будет удалён из ассортимента.`
              : 'Товар будет удалён из ассортимента.'
          }
          confirmLabel="Удалить"
          onConfirm={confirmDeleteProduct}
          onCancel={() => setPendingDeleteProductId(null)}
        />
      </div>
  );
}
