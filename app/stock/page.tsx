'use client';

import { memo, useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Edit2,
  Package,
  Plus,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { inventoryService, subscribeToInventory } from '../../lib/services/inventory';
import { historyService } from '../../lib/services/history';
import { requestService, subscribeToRequest } from '../../lib/services/purchase-requests';
import { typeService, subscribeToTypes } from '../../lib/services/types';
import { getStoreStorageKey } from '../../lib/services/store-scope';
import { Flower, ProductType, PurchaseRequest, RequestItem } from '../../lib/types';
import { useFavorites } from '../../lib/hooks/useFavorites';
import { useDebouncedValue } from '../../lib/hooks/useDebouncedValue';
import { useIncrementalList } from '../../lib/hooks/useIncrementalList';
import { usePersistentViewMode } from '../../lib/hooks/usePersistentViewMode';
import { matchesTypeFilter } from '../../lib/utils/product-filter';
import { buildProductSuggestions, matchesProductSearch } from '../../lib/utils/product-search';
import { useToast } from '../../providers/ToastProvider';
import { LOW_STOCK_THRESHOLD } from '../../shared/constants/notifications';
import { RequestModal } from '../../components/ui/RequestModal/RequestModal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog/ConfirmDialog';
import { FavoriteButton } from '../../components/ui/FavoriteButton/FavoriteButton';
import { SearchInput } from '../../components/ui/SearchInput/SearchInput';
import { ViewToggle } from '../../components/ui/ViewToggle/ViewToggle';
import { ListFooter } from '../../components/ui/ListFooter/ListFooter';
import styles from '../assortment/page.module.css';

// Стабильные ссылки для серверного рендеринга
const EMPTY_REQUESTS: PurchaseRequest[] = [];
const EMPTY_FLOWERS: Flower[] = [];
const EMPTY_INVENTORY: Record<string, number> = {};
const EMPTY_TYPES: ProductType[] = [];
const STOCK_PAGE_SIZE = 30;

type StockSortMode = 'desc' | 'asc' | 'random';

interface StockProductCardProps {
  flower: Flower;
  stock: number;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
}

const getStockStatus = (stock: number) => {
  if (stock === 0) return { label: 'Нет в наличии', color: '#ef4444' };
  if (stock < LOW_STOCK_THRESHOLD) return { label: 'Заканчивается', color: '#f59e0b' };

  return { label: 'В наличии', color: 'var(--badge-positive-text)' };
};

const StockProductCard = memo(({
  flower,
  stock,
  isFavorite,
  onToggleFavorite,
}: StockProductCardProps) => {
  const status = getStockStatus(stock);

  return (
    <div className={styles['product-card']}>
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
        <div className={styles['product-card__name']}>{flower.name}</div>
        <div className={styles['product-card__stock']}>{stock} шт.</div>
        <div className={styles['product-card__status']} style={{ color: status.color }}>
          {status.label}
        </div>
      </div>
    </div>
  );
});
StockProductCard.displayName = 'StockProductCard';

const shuffleIds = (ids: string[]): string[] => {
  const result = [...ids];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result;
};

export default function StockPage() {
    const flowers = useSyncExternalStore(subscribeToFlowers, () => flowerService.getFlowers(), () => EMPTY_FLOWERS);
    const inventory = useSyncExternalStore(subscribeToInventory, () => inventoryService.getInventory(), () => EMPTY_INVENTORY);
    const types = useSyncExternalStore(subscribeToTypes, () => typeService.getTypes(), () => EMPTY_TYPES);

    const activeRequest = useSyncExternalStore(subscribeToRequest, () => requestService.getActiveRequest(), () => null);
    const history = useSyncExternalStore(subscribeToRequest, () => requestService.getHistory(), () => EMPTY_REQUESTS);

    const { favorites, toggleFavorite } = useFavorites();
    const { showToast } = useToast();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const debouncedSearchQuery = useDebouncedValue(searchQuery, 200);
    const [selectedTypeId, setSelectedTypeId] = useState('all');
    const [sortMode, setSortMode] = useState<StockSortMode>('desc');
    const [randomIds, setRandomIds] = useState<string[]>([]);
    const [viewMode, setViewMode] = usePersistentViewMode(
        getStoreStorageKey('stock-view'),
        'list',
    );

    const baseFlowers = useMemo(() => {
        return flowers.filter((flower) => matchesTypeFilter(flower, selectedTypeId, favorites));
    }, [flowers, selectedTypeId, favorites]);

    const filteredFlowers = useMemo(() => {
        return baseFlowers.filter((flower) =>
            matchesProductSearch(flower.name, debouncedSearchQuery),
        );
    }, [baseFlowers, debouncedSearchQuery]);

    const searchSuggestions = useMemo(() => {
        return buildProductSuggestions(baseFlowers, debouncedSearchQuery, {
            limit: 8,
            getHint: (flower) => `${inventory[flower.id] || 0} шт.`,
        });
    }, [baseFlowers, debouncedSearchQuery, inventory]);

    const sortedFlowers = useMemo(() => {
        if (sortMode === 'desc' || sortMode === 'asc') {
            const direction = sortMode === 'desc' ? -1 : 1;

            return [...filteredFlowers].sort((left, right) => {
                const difference = (inventory[left.id] || 0) - (inventory[right.id] || 0);
                if (difference !== 0) return difference * direction;

                return left.name.localeCompare(right.name, 'ru');
            });
        }

        const order = new Map(randomIds.map((id, index) => [id, index]));

        return [...filteredFlowers].sort((left, right) => {
            return (order.get(left.id) ?? Number.MAX_SAFE_INTEGER) -
                (order.get(right.id) ?? Number.MAX_SAFE_INTEGER);
        });
    }, [filteredFlowers, sortMode, inventory, randomIds]);

    const {
        visibleItems,
        hasMore,
        loadMore,
        sentinelRef,
        total,
        visibleCount,
    } = useIncrementalList(sortedFlowers, {
        pageSize: STOCK_PAGE_SIZE,
        resetKey: `${debouncedSearchQuery}|${selectedTypeId}|${sortMode}`,
    });

    const sortConfig = sortMode === 'desc'
        ? { label: 'по убыванию остатка', icon: ArrowDown }
        : sortMode === 'asc'
            ? { label: 'по возрастанию остатка', icon: ArrowUp }
            : { label: 'случайный порядок', icon: Shuffle };
    const SortIcon = sortConfig.icon;

    const handleCycleSort = () => {
        const nextMode: StockSortMode = sortMode === 'desc'
            ? 'asc'
            : sortMode === 'asc'
                ? 'random'
                : 'desc';

        if (nextMode === 'random') {
            setRandomIds(shuffleIds(flowers.map((flower) => flower.id)));
        }

        setSortMode(nextMode);
    };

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

        // Пополняем остатки одним сохранением
        const stockDeltas: Record<string, number> = {};
        activeRequest.items.forEach((item) => {
            stockDeltas[item.flowerId] = (stockDeltas[item.flowerId] ?? 0) + item.quantity;
        });
        inventoryService.updateStockBatch(stockDeltas);

        // Записываем в историю операций
        historyService.addRecord(
            'purchase',
            activeRequest.totalAmount,
            totalItems,
            activeRequest.items.map((item) => ({
                id: item.flowerId,
                name: item.name,
                quantity: item.quantity,
                price: item.customPrice,
            }))
        );

        // Завершаем заявку
        requestService.completeRequest();

        // Уведомляем
        window.dispatchEvent(new Event('history-updated'));
        window.dispatchEvent(new Event('request-updated'));

        showToast('Заявка завершена! Товары добавлены на склад.', 'success');
    }, [activeRequest, showToast]);

    // Отмена заявки
    const handleCancelRequest = () => {
        setIsCancelConfirmOpen(true);
    };

    const confirmCancelRequest = () => {
        requestService.clearActiveRequest();
        window.dispatchEvent(new Event('request-updated'));
        showToast('Заявка отменена', 'info');
        setIsCancelConfirmOpen(false);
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
                <div className="mb-6 rounded-lg border border-primary bg-card p-4 sm:p-5">
                    <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                            <h2 className="flex items-center gap-2 text-base font-semibold sm:text-lg">
                                <span className="inline-block size-2 shrink-0 rounded-full bg-amber-500"></span>
                                Активная заявка на закупку
                            </h2>
                            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                                <span>Создана: {new Date(activeRequest.createdAt).toLocaleString('ru-RU')}</span>
                                <span>Завершена: —</span>
                                <span className="font-semibold">Сумма: {activeRequest.totalAmount.toLocaleString('ru-RU')} ₽</span>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button onClick={() => setIsModalOpen(true)} className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm">
                                <Edit2 size={14} /> Редактировать
                            </button>
                            <button onClick={handleCompleteRequest} className="inline-flex items-center gap-1 rounded-md bg-[var(--badge-positive-bg)] px-3 py-1.5 text-sm font-semibold text-[var(--badge-positive-text)]">
                                <CheckCircle2 size={14} /> Завершить
                            </button>
                            <button onClick={handleCancelRequest} className="inline-flex items-center gap-1 rounded-md bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-500">
                                <XCircle size={14} /> Отменить
                            </button>
                        </div>
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-2">
                        {activeRequest.items.map((item) => (
                            <div key={item.flowerId} className="flex shrink-0 items-center gap-2 rounded-full bg-muted px-3 py-1 text-sm">
                                <span className="font-medium">{item.name}</span>
                                <span className="text-muted-foreground">{item.quantity} шт. × {item.customPrice} ₽</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className={styles.toolbar}>
                <div className={styles['toolbar__row']}>
                    <SearchInput
                        className={styles['toolbar__search']}
                        value={searchQuery}
                        onChange={setSearchQuery}
                        suggestions={searchSuggestions}
                        placeholder="Поиск товара по названию..."
                        ariaLabel="Поиск по остаткам"
                    />
                    <ViewToggle value={viewMode} onChange={setViewMode} />
                </div>
                <div className={styles['category-tabs']} role="tablist" aria-label="Фильтр остатков по типу">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={selectedTypeId === 'all'}
                        className={`${styles['category-tab']} ${selectedTypeId === 'all' ? styles['category-tab--active'] : ''}`}
                        onClick={() => setSelectedTypeId('all')}
                    >
                        Все
                    </button>
                    {types.map((type) => (
                        <button
                            key={type.id}
                            type="button"
                            role="tab"
                            aria-selected={selectedTypeId === type.id}
                            className={`${styles['category-tab']} ${selectedTypeId === type.id ? styles['category-tab--active'] : ''}`}
                            onClick={() => setSelectedTypeId(type.id)}
                        >
                            {type.name}
                        </button>
                    ))}
                </div>
            </div>

            {/* --- ТАБЛИЦА/КАРТОЧКИ ОСТАТКОВ --- */}
            {viewMode === 'list' ? (
                <div className={styles['table-container']}>
                    <table className={styles.table}>
                        <thead>
                        <tr>
                            <th>Товар</th>
                            <th>
                                <button
                                    type="button"
                                    className={styles['sort-button']}
                                    onClick={handleCycleSort}
                                    title={`Сортировка: ${sortConfig.label}. Нажмите для смены порядка`}
                                    aria-label={`Сортировка по остатку: ${sortConfig.label}`}
                                >
                                    Остаток <SortIcon size={14} />
                                </button>
                            </th>
                            <th>Статус</th>
                        </tr>
                        </thead>
                        <tbody>
                        {visibleItems.map((flower) => {
                            const stock = inventory[flower.id] || 0;
                            const status = getStockStatus(stock);

                            return (
                                <tr key={flower.id}>
                                    <td>
                                        <div className={styles['flower-cell']}>
                                            <div style={{ position: 'relative', width: 36, height: 36, flexShrink: 0 }}>
                                                <Image src={flower.image} alt={flower.name} fill sizes="36px" style={{ objectFit: 'cover', borderRadius: '8px' }} unoptimized={flower.image.startsWith('data:')} />
                                            </div>
                                            <div className={styles['flower-cell__body']}>
                                                <div className={styles['flower-name']}>{flower.name}</div>
                                                <FavoriteButton
                                                    size="sm"
                                                    isFavorite={favorites.includes(flower.id)}
                                                    onToggle={() => toggleFavorite(flower.id)}
                                                />
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ fontWeight: 600 }}>{stock} шт.</td>
                                    <td>
                                        <span style={{ color: status.color, fontSize: '0.85rem' }}>
                                            {status.label}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}
                        {sortedFlowers.length === 0 && (
                            <tr>
                                <td colSpan={3} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                                    {flowers.length === 0
                                        ? 'В ассортименте пока нет товаров'
                                        : 'Ничего не найдено. Измените поиск или тип'}
                                </td>
                            </tr>
                        )}
                        {hasMore && (
                            <tr>
                                <td colSpan={3}>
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
                        <StockProductCard
                            key={flower.id}
                            flower={flower}
                            stock={inventory[flower.id] || 0}
                            isFavorite={favorites.includes(flower.id)}
                            onToggleFavorite={toggleFavorite}
                        />
                    ))}
                    {sortedFlowers.length === 0 && (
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
                            {history.map((req) => (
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
                key={isModalOpen ? (activeRequest?.id ?? 'new') : 'closed'}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                flowers={flowers}
                initialRequest={activeRequest}
                onSave={handleSaveRequest}
            />

            <ConfirmDialog
                isOpen={isCancelConfirmOpen}
                title="Отменить заявку?"
                description="Заявка на закупку будет удалена без возможности восстановления."
                confirmLabel="Отменить заявку"
                cancelLabel="Оставить"
                onConfirm={confirmCancelRequest}
                onCancel={() => setIsCancelConfirmOpen(false)}
            />
        </div>
    );
}
