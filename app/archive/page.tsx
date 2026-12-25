'use client';

import { FormEvent, memo, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Archive,
  CalendarDays,
  Check,
  ListPlus,
  NotebookPen,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog/ConfirmDialog';
import { Counter } from '../../components/ui/Counter/Counter';
import { Input } from '../../components/ui/Input/Input';
import { ListFooter } from '../../components/ui/ListFooter/ListFooter';
import { Modal } from '../../components/ui/Modal/Modal';
import { NumberInput } from '../../components/ui/NumberInput/NumberInput';
import { SearchInput } from '../../components/ui/SearchInput/SearchInput';
import { Select } from '../../components/ui/Select/Select';
import { ViewToggle } from '../../components/ui/ViewToggle/ViewToggle';
import { FLOWERS_TYPE_ID } from '../../lib/default-catalog';
import { useDebouncedValue } from '../../lib/hooks/useDebouncedValue';
import { useIncrementalList } from '../../lib/hooks/useIncrementalList';
import { useIsHydrated } from '../../lib/hooks/useIsHydrated';
import {
  usePersistentViewMode,
  ProductViewMode,
} from '../../lib/hooks/usePersistentViewMode';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { historyService, subscribeToHistory } from '../../lib/services/history';
import { getStoreStorageKey } from '../../lib/services/store-scope';
import {
  typeService,
  subscribeToTypes,
  isFavoritesTypeId,
} from '../../lib/services/types';
import { Flower, OperationItem, OperationRecord, ProductType } from '../../lib/types';
import {
  calculateArchiveItemsTotal,
  createArchiveSaleItem,
  getArchiveDateValue,
  normalizeArchiveSaleItems,
  parseArchiveAmount,
  parseArchiveDate,
} from '../../lib/utils/archive';
import { formatDate, formatMoney, formatOperationComposition } from '../../lib/utils/format';
import { ALL_TYPE_FILTER_ID } from '../../lib/utils/product-filter';
import { buildProductSuggestions, matchesProductSearch } from '../../lib/utils/product-search';
import { sanitizeNumericInput } from '../../lib/utils/numeric';
import { useToast } from '../../providers/ToastProvider';
import styles from './page.module.css';

const EMPTY_FLOWERS: Flower[] = [];
const EMPTY_TYPES: ProductType[] = [];
const EMPTY_HISTORY: OperationRecord[] = [];
const DEFAULT_PRODUCT_IMAGE = 'https://via.placeholder.com/150?text=Нет+фото';
const MAX_QUANTITY = 9999;
const ARCHIVE_PAGE_SIZE = 12;

type EntryMode = 'single' | 'batch';

interface ArchiveProductForm {
  name: string;
  typeId: string;
  price: string;
  purchasePrice: string;
}

interface BatchRow {
  id: string;
  date: string;
  revenue: string;
}

const EMPTY_PRODUCT_FORM: ArchiveProductForm = {
  name: '',
  typeId: '',
  price: '',
  purchasePrice: '',
};

interface ArchiveProductCardProps {
  flower: Flower;
  isSelected: boolean;
  viewMode: ProductViewMode;
  onToggle: (flower: Flower) => void;
}

const ArchiveProductCard = memo(
  ({ flower, isSelected, viewMode, onToggle }: ArchiveProductCardProps) => {
    const isList = viewMode === 'list';
    const cardClassName = [
      styles['product-card'],
      isSelected ? styles['product-card--selected'] : '',
      isList ? styles['product-card--list'] : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <div
        className={cardClassName}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        onClick={() => onToggle(flower)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          onToggle(flower);
        }}
      >
        <div
          className={`${styles['product-card__image']} ${
            isList ? styles['product-card__image--list'] : ''
          }`}
        >
          <Image
            src={flower.image}
            alt={flower.name}
            fill
            sizes={isList ? '40px' : '(max-width: 768px) 50vw, 160px'}
            style={{ objectFit: 'cover' }}
            unoptimized={flower.image.startsWith('data:')}
            draggable={false}
          />
          {isSelected && (
            <span className={styles['product-card__check']}>
              <Check size={14} />
            </span>
          )}
        </div>
        <div
          className={`${styles['product-card__content']} ${
            isList ? styles['product-card__content--list'] : ''
          }`}
        >
          <span className={styles['product-card__name']}>{flower.name}</span>
          <span className={styles['product-card__footer']}>
            <span className={styles['product-card__price']}>{formatMoney(flower.price)}</span>
            <span className={styles['product-card__state']}>
              {isSelected ? 'В продаже' : 'Добавить'}
            </span>
          </span>
        </div>
      </div>
    );
  },
);
ArchiveProductCard.displayName = 'ArchiveProductCard';

const createBatchRow = (id: string): BatchRow => ({
  id,
  date: getArchiveDateValue(),
  revenue: '',
});

export default function ArchivePage() {
  const isHydrated = useIsHydrated();
  const { showToast } = useToast();

  const flowers = useSyncExternalStore(
    subscribeToFlowers,
    () => flowerService.getFlowers(),
    () => EMPTY_FLOWERS,
  );
  const types = useSyncExternalStore(
    subscribeToTypes,
    () => typeService.getTypes(),
    () => EMPTY_TYPES,
  );
  const history = useSyncExternalStore(
    subscribeToHistory,
    () => historyService.getHistory(),
    () => EMPTY_HISTORY,
  );

  const formCardRef = useRef<HTMLElement>(null);
  const nextBatchRowIdRef = useRef(1);

  const [entryMode, setEntryMode] = useState<EntryMode>('single');
  const [dateValue, setDateValue] = useState(() => getArchiveDateValue());
  const [revenueValue, setRevenueValue] = useState('');
  const [isRevenueAuto, setIsRevenueAuto] = useState(true);
  const [lines, setLines] = useState<OperationItem[]>([]);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [batchRows, setBatchRows] = useState<BatchRow[]>(() => [
    createBatchRow('batch-row-0'),
  ]);
  const [productQuery, setProductQuery] = useState('');
  const [activeTypeId, setActiveTypeId] = useState(ALL_TYPE_FILTER_ID);
  const [viewMode, setViewMode] = usePersistentViewMode(
    getStoreStorageKey('archive-view'),
    'cards',
  );
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ArchiveProductForm>(EMPTY_PRODUCT_FORM);
  const [pendingDeleteSaleId, setPendingDeleteSaleId] = useState<string | null>(null);

  const todayValue = getArchiveDateValue();
  const debouncedQuery = useDebouncedValue(productQuery, 200);

  const archivedSales = useMemo(
    () =>
      history
        .filter((record) => record.type === 'sale' && record.isArchived)
        .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime()),
    [history],
  );

  const editingRecord =
    archivedSales.find((record) => record.id === editingRecordId) ?? null;
  const pendingDeleteSale =
    archivedSales.find((record) => record.id === pendingDeleteSaleId) ?? null;

  const selectedIds = useMemo(() => new Set(lines.map((line) => line.id)), [lines]);

  const linesTotal = useMemo(() => calculateArchiveItemsTotal(lines), [lines]);
  const totalUnits = useMemo(
    () => lines.reduce((sum, line) => sum + line.quantity, 0),
    [lines],
  );

  const revenueAmount = parseArchiveAmount(revenueValue);
  const isRevenueValid = Number.isFinite(revenueAmount) && revenueAmount > 0;
  const isRevenueDifferentFromLines =
    lines.length > 0 && (!isRevenueValid || Math.abs(revenueAmount - linesTotal) > 0.001);

  const typeTabs = useMemo(
    () => types.filter((type) => !isFavoritesTypeId(type.id)),
    [types],
  );

  const typeOptions = useMemo(
    () => typeTabs.map((type) => ({ value: type.id, label: type.name })),
    [typeTabs],
  );

  const catalogFlowers = useMemo(() => {
    const sorted = [...flowers].sort(
      (left, right) => (right.popularity || 0) - (left.popularity || 0),
    );

    if (activeTypeId === ALL_TYPE_FILTER_ID) return sorted;

    return sorted.filter((flower) => flower.typeId === activeTypeId);
  }, [flowers, activeTypeId]);

  const filteredCatalogFlowers = useMemo(
    () =>
      catalogFlowers.filter((flower) => matchesProductSearch(flower.name, debouncedQuery)),
    [catalogFlowers, debouncedQuery],
  );

  const productSuggestions = useMemo(
    () =>
      buildProductSuggestions(catalogFlowers, debouncedQuery, {
        limit: 8,
        getHint: (flower) => formatMoney(flower.price),
      }),
    [catalogFlowers, debouncedQuery],
  );

  const {
    visibleItems: visibleCatalogFlowers,
    hasMore,
    loadMore,
    sentinelRef,
    total,
    visibleCount,
  } = useIncrementalList(filteredCatalogFlowers, {
    pageSize: ARCHIVE_PAGE_SIZE,
    resetKey: `${debouncedQuery}|${activeTypeId}`,
  });

  const applyLines = (nextLines: OperationItem[]) => {
    setLines(nextLines);

    if (!isRevenueAuto) return;

    const nextTotal = calculateArchiveItemsTotal(nextLines);
    setRevenueValue(nextTotal > 0 ? String(nextTotal) : '');
  };

  const handleToggleProduct = (flower: Flower) => {
    if (selectedIds.has(flower.id)) {
      applyLines(lines.filter((line) => line.id !== flower.id));
      return;
    }

    applyLines([...lines, createArchiveSaleItem(flower, 1, flower.price)]);
  };

  const handleSelectSuggestion = (flowerId: string) => {
    const flower = flowers.find((item) => item.id === flowerId);
    if (!flower) return;

    if (!selectedIds.has(flower.id)) {
      applyLines([...lines, createArchiveSaleItem(flower, 1, flower.price)]);
    }

    setProductQuery('');
  };

  const handlePriceChange = (itemId: string, price: number) => {
    applyLines(
      lines.map((line) =>
        line.id === itemId ? { ...line, price: Math.max(0, price) } : line,
      ),
    );
  };

  const handlePurchasePriceChange = (itemId: string, purchasePrice: number) => {
    applyLines(
      lines.map((line) => {
        if (line.id !== itemId) return line;

        const nextLine: OperationItem = { ...line };

        if (purchasePrice > 0) {
          nextLine.purchasePrice = purchasePrice;
        } else {
          delete nextLine.purchasePrice;
        }

        return nextLine;
      }),
    );
  };

  const handleQuantityChange = (itemId: string, quantity: number) => {
    applyLines(
      lines.map((line) =>
        line.id === itemId
          ? { ...line, quantity: Math.min(MAX_QUANTITY, Math.max(1, quantity)) }
          : line,
      ),
    );
  };

  const handleRemoveLine = (itemId: string) => {
    applyLines(lines.filter((line) => line.id !== itemId));
  };

  const handleApplyLinesTotal = () => {
    setRevenueValue(String(linesTotal));
    setIsRevenueAuto(true);
  };

  const resetSingleForm = () => {
    setDateValue(getArchiveDateValue());
    setRevenueValue('');
    setIsRevenueAuto(true);
    setLines([]);
    setEditingRecordId(null);
    setProductQuery('');
  };

  const handleStartEdit = (record: OperationRecord) => {
    setEntryMode('single');
    setEditingRecordId(record.id);
    setDateValue(getArchiveDateValue(new Date(record.date)));
    setRevenueValue(String(record.amount));
    setIsRevenueAuto(false);
    setLines(record.items ? normalizeArchiveSaleItems(record.items) : []);
    setProductQuery('');
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    const saleDate = parseArchiveDate(dateValue, new Date());
    if (!saleDate) {
      showToast('Укажите корректную дату не позже сегодняшнего дня', 'error');
      return;
    }

    if (!isRevenueValid) {
      showToast('Укажите выручку за день больше нуля', 'error');
      return;
    }

    const hasInvalidLine = lines.some(
      (line) => line.quantity < 1 || !Number.isFinite(line.price) || line.price <= 0,
    );
    if (hasInvalidLine) {
      showToast('Укажите цену продажи и количество для каждой позиции', 'error');
      return;
    }

    const items = lines.length > 0 ? normalizeArchiveSaleItems(lines) : undefined;
    const itemsCount = items
      ? items.reduce((sum, item) => sum + item.quantity, 0)
      : 0;

    try {
      if (editingRecord) {
        historyService.updateRecord(editingRecord.id, {
          date: saleDate.toISOString(),
          amount: revenueAmount,
          itemsCount,
          items,
          discountPercent: 0,
        });
        resetSingleForm();
        showToast('Архивная запись обновлена', 'success');
        return;
      }

      historyService.addRecord('sale', revenueAmount, itemsCount, items, 0, {
        date: saleDate,
        isArchived: true,
      });
      resetSingleForm();
      showToast(
        items ? 'Архивная продажа с детализацией внесена' : 'Выручка за день внесена',
        'success',
      );
    } catch (error) {
      console.error('Ошибка сохранения архивной записи:', error);
      showToast('Не удалось сохранить архивную запись', 'error');
    }
  };

  const handleAddBatchRow = () => {
    const rowId = `batch-row-${nextBatchRowIdRef.current}`;
    nextBatchRowIdRef.current += 1;
    setBatchRows((previous) => [...previous, createBatchRow(rowId)]);
  };

  const handleBatchRowChange = (
    rowId: string,
    field: 'date' | 'revenue',
    value: string,
  ) => {
    setBatchRows((previous) =>
      previous.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)),
    );
  };

  const handleRemoveBatchRow = (rowId: string) => {
    setBatchRows((previous) => {
      if (previous.length <= 1) return previous;
      return previous.filter((row) => row.id !== rowId);
    });
  };

  const handleBatchSubmit = (event: FormEvent) => {
    event.preventDefault();

    const parsedRows: { date: Date; amount: number }[] = [];
    const seenDates = new Set<string>();

    for (const row of batchRows) {
      const saleDate = parseArchiveDate(row.date, new Date());
      if (!saleDate) {
        showToast(
          'Проверьте даты: они должны быть корректными и не позже сегодняшнего дня',
          'error',
        );
        return;
      }

      const amount = parseArchiveAmount(row.revenue);
      if (!Number.isFinite(amount) || amount <= 0) {
        showToast('Укажите положительную выручку для каждого дня', 'error');
        return;
      }

      const normalizedDate = getArchiveDateValue(saleDate);
      if (seenDates.has(normalizedDate)) {
        showToast(`Дата ${formatDate(saleDate.toISOString())} указана дважды`, 'error');
        return;
      }

      seenDates.add(normalizedDate);
      parsedRows.push({ date: saleDate, amount });
    }

    try {
      parsedRows.forEach(({ date, amount }) => {
        historyService.addRecord('sale', amount, 0, undefined, 0, {
          date,
          isArchived: true,
        });
      });
      setBatchRows([createBatchRow(`batch-row-${nextBatchRowIdRef.current}`)]);
      nextBatchRowIdRef.current += 1;
      showToast(
        parsedRows.length === 1
          ? 'Выручка за день внесена'
          : `Внесено дней: ${parsedRows.length}`,
        'success',
      );
    } catch (error) {
      console.error('Ошибка пакетного сохранения архива:', error);
      showToast('Не удалось сохранить архивные записи', 'error');
    }
  };

  const handleOpenProductModal = () => {
    const defaultTypeId =
      types.find((type) => type.id === FLOWERS_TYPE_ID)?.id ??
      types.find((type) => !isFavoritesTypeId(type.id))?.id ??
      '';

    setProductForm({ ...EMPTY_PRODUCT_FORM, typeId: defaultTypeId });
    setIsProductModalOpen(true);
  };

  const handleCloseProductModal = () => {
    setIsProductModalOpen(false);
    setProductForm(EMPTY_PRODUCT_FORM);
  };

  const handleCreateProduct = (event: FormEvent) => {
    event.preventDefault();

    const name = productForm.name.trim();
    const price = parseArchiveAmount(productForm.price);
    const purchasePriceRaw = productForm.purchasePrice.trim();
    const purchasePrice = purchasePriceRaw ? parseArchiveAmount(purchasePriceRaw) : 0;

    if (!name) {
      showToast('Введите наименование товара', 'error');
      return;
    }

    if (!productForm.typeId) {
      showToast('Выберите тип продукта', 'error');
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      showToast('Укажите корректную цену продажи', 'error');
      return;
    }

    if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
      showToast('Укажите корректную цену закупки', 'error');
      return;
    }

    try {
      const created = flowerService.addFlower({
        name,
        price,
        purchasePrice,
        image: DEFAULT_PRODUCT_IMAGE,
        description: '',
        typeId: productForm.typeId,
      });

      window.dispatchEvent(new Event('flowers-updated'));
      applyLines([...lines, createArchiveSaleItem(created, 1, created.price)]);
      setProductQuery('');
      handleCloseProductModal();
      showToast('Товар добавлен в ассортимент', 'success');
    } catch (error) {
      console.error('Ошибка создания товара:', error);
      showToast('Не удалось создать товар', 'error');
    }
  };

  const handleConfirmDelete = () => {
    if (!pendingDeleteSale) return;

    try {
      const isDeleted = historyService.deleteRecord(pendingDeleteSale.id);
      if (!isDeleted) {
        showToast('Не удалось удалить архивную запись', 'error');
        return;
      }

      if (editingRecordId === pendingDeleteSale.id) {
        resetSingleForm();
      }

      setPendingDeleteSaleId(null);
      showToast('Архивная запись удалена', 'success');
    } catch (error) {
      console.error('Ошибка удаления архивной записи:', error);
      showToast('Не удалось удалить архивную запись', 'error');
    }
  };

  if (!isHydrated) {
    return (
      <div className={styles.page}>
        <div className={styles['page-state']}>Загрузка архива...</div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          <Archive size={24} /> Архивные данные
        </h1>
        <p className={styles.subtitle}>
          Перенесите выручку из тетради за прошлые даты. Обязательно укажите только день
          и сумму выручки, а детализацию по цветам можно добавить при желании. Записи
          появятся в истории и статистике, но не изменят остатки склада.
        </p>
      </div>

      <div className={styles.layout}>
        <section
          ref={formCardRef}
          className={styles.card}
          aria-labelledby="archive-form-title"
        >
          <div className={styles['form-head']}>
            <h2 id="archive-form-title" className={styles['card__title']}>
              <NotebookPen size={18} />{' '}
              {editingRecord ? 'Редактирование архивной записи' : 'Новая архивная запись'}
            </h2>
            {!editingRecord && (
              <div
                className={styles['mode-tabs']}
                role="tablist"
                aria-label="Режим внесения архивных данных"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={entryMode === 'single'}
                  className={`${styles['mode-tab']} ${
                    entryMode === 'single' ? styles['mode-tab--active'] : ''
                  }`}
                  onClick={() => setEntryMode('single')}
                >
                  Один день
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={entryMode === 'batch'}
                  className={`${styles['mode-tab']} ${
                    entryMode === 'batch' ? styles['mode-tab--active'] : ''
                  }`}
                  onClick={() => setEntryMode('batch')}
                >
                  Несколько дней
                </button>
              </div>
            )}
          </div>

          {entryMode === 'batch' ? (
            <form className={styles.form} onSubmit={handleBatchSubmit} noValidate>
              <p className={styles.hint}>
                <ListPlus size={15} />
                Добавьте строки «дата — выручка». Каждый день сохранится отдельной
                архивной записью без детализации по товарам.
              </p>

              <div className={styles['batch-list']}>
                {batchRows.map((row, index) => (
                  <div key={row.id} className={styles['batch-row']}>
                    <Input
                      label="Дата"
                      id={`${row.id}-date`}
                      type="date"
                      max={todayValue}
                      value={row.date}
                      onChange={(event) =>
                        handleBatchRowChange(row.id, 'date', event.target.value)
                      }
                    />
                    <Input
                      label="Выручка за день (₽)"
                      id={`${row.id}-revenue`}
                      type="text"
                      inputMode="numeric"
                      value={row.revenue}
                      onChange={(event) =>
                        handleBatchRowChange(
                          row.id,
                          'revenue',
                          sanitizeNumericInput(event.target.value),
                        )
                      }
                    />
                    <button
                      type="button"
                      className={styles['batch-remove-btn']}
                      onClick={() => handleRemoveBatchRow(row.id)}
                      disabled={batchRows.length <= 1}
                      title="Удалить строку"
                      aria-label={`Удалить строку ${index + 1}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className={styles['add-row-btn']}
                onClick={handleAddBatchRow}
              >
                <Plus size={16} /> Добавить день
              </button>

              <div className={styles['form-footer']}>
                <div className={styles.total}>
                  <span>Дней: {batchRows.length}</span>
                </div>
                <button type="submit" className={styles['submit-btn']}>
                  <Archive size={16} /> Внести выручку за дни
                </button>
              </div>
            </form>
          ) : (
            <form className={styles.form} onSubmit={handleSubmit} noValidate>
              <div className={styles['top-grid']}>
                <Input
                  label="Дата продажи"
                  id="archive-date"
                  type="date"
                  max={todayValue}
                  value={dateValue}
                  onChange={(event) => setDateValue(event.target.value)}
                />
                <Input
                  label="Выручка за день (₽)"
                  id="archive-revenue"
                  type="text"
                  inputMode="numeric"
                  placeholder="Например, 5400"
                  value={revenueValue}
                  onChange={(event) => {
                    setRevenueValue(sanitizeNumericInput(event.target.value));
                    setIsRevenueAuto(false);
                  }}
                />
              </div>

              <p className={styles.hint}>
                <CalendarDays size={15} />
                Укажите день из тетради и общую выручку. Время для архивной записи не
                требуется, а товары ниже можно не добавлять.
              </p>

              {isRevenueDifferentFromLines && (
                <div className={styles['revenue-sync']}>
                  <span>
                    Сумма позиций: <strong>{formatMoney(linesTotal)}</strong>
                    {isRevenueValid && (
                      <> · выручка: <strong>{formatMoney(revenueAmount)}</strong></>
                    )}
                  </span>
                  <button
                    type="button"
                    className={styles['link-btn']}
                    onClick={handleApplyLinesTotal}
                  >
                    Подставить сумму позиций
                  </button>
                </div>
              )}

              <div className={styles.section}>
                <div className={styles['section-head']}>
                  <h3 className={styles['section-title']}>
                    <Receipt size={16} /> Детализация по товарам
                    <span className={styles['optional-badge']}>необязательно</span>
                  </h3>
                  {lines.length > 0 && (
                    <span className={styles['section-meta']}>
                      {totalUnits} шт. · {formatMoney(linesTotal)}
                    </span>
                  )}
                </div>

                {lines.length === 0 ? (
                  <div className={styles['items-empty']}>
                    <Receipt size={18} />
                    Товары не выбраны — сохранится только выручка за день.
                  </div>
                ) : (
                  <ul className={styles.items}>
                    {lines.map((line) => (
                      <li key={line.id} className={styles.item}>
                        <div className={styles['item__info']}>
                          <span className={styles['item__name']}>{line.name}</span>
                          <div className={styles['item__meta']}>
                            <span className={styles['item__sum']}>
                              {formatMoney(line.price * line.quantity)}
                            </span>
                            <span className={styles['item__purchase']}>
                              <span>Закупка</span>
                              <NumberInput
                                value={line.purchasePrice ?? ''}
                                onChange={(value) =>
                                  handlePurchasePriceChange(line.id, value)
                                }
                                className={styles['purchase-input']}
                                aria-label={`Закупочная цена ${line.name}`}
                                placeholder="0"
                              />
                              <span>₽</span>
                            </span>
                          </div>
                        </div>
                        <div className={styles['item__controls']}>
                          <NumberInput
                            value={line.price}
                            onChange={(value) => handlePriceChange(line.id, value)}
                            className={styles['price-input']}
                            aria-label={`Цена продажи ${line.name}`}
                          />
                          <span className={styles['price-unit']}>₽</span>
                          <Counter
                            value={line.quantity}
                            max={MAX_QUANTITY}
                            onChange={(value) => handleQuantityChange(line.id, value)}
                          />
                          <button
                            type="button"
                            className={styles['remove-btn']}
                            onClick={() => handleRemoveLine(line.id)}
                            aria-label={`Убрать ${line.name}`}
                            title="Убрать позицию"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className={styles['form-footer']}>
                <div className={styles.total}>
                  <span>
                    Выручка: {formatMoney(isRevenueValid ? revenueAmount : 0)}
                  </span>
                  {lines.length > 0 && (
                    <span className={styles['total__secondary']}>
                      {totalUnits} шт. · позиции {formatMoney(linesTotal)}
                    </span>
                  )}
                </div>
                <div className={styles['form-actions']}>
                  {editingRecord && (
                    <button
                      type="button"
                      className={styles['btn-secondary']}
                      onClick={resetSingleForm}
                    >
                      Отмена
                    </button>
                  )}
                  <button type="submit" className={styles['submit-btn']}>
                    {editingRecord ? (
                      <>
                        <Check size={16} /> Сохранить изменения
                      </>
                    ) : (
                      <>
                        <Archive size={16} />{' '}
                        {lines.length > 0 ? 'Внести запись' : 'Внести выручку'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>

        <div className={styles['side-column']}>
          <section
            className={`${styles.card} ${styles['catalog-card']}`}
            aria-labelledby="archive-catalog-title"
          >
            <div className={styles['catalog-head']}>
              <h2 id="archive-catalog-title" className={styles['card__title']}>
                <Plus size={18} /> Товары
              </h2>
              <ViewToggle value={viewMode} onChange={setViewMode} />
            </div>

            <div className={styles['add-row']}>
              <SearchInput
                className={styles.search}
                value={productQuery}
                onChange={setProductQuery}
                suggestions={productSuggestions}
                onSuggestionSelect={(suggestion) =>
                  handleSelectSuggestion(suggestion.id)
                }
                placeholder="Найти цветок или букет..."
                ariaLabel="Товар для архивной продажи"
              />
              <button
                type="button"
                className={styles['create-product-btn']}
                onClick={handleOpenProductModal}
              >
                <Plus size={16} /> Новый товар
              </button>
            </div>

            <div className={styles['category-tabs']}>
              <button
                type="button"
                className={`${styles['category-tab']} ${
                  activeTypeId === ALL_TYPE_FILTER_ID
                    ? styles['category-tab--active']
                    : ''
                }`}
                onClick={() => setActiveTypeId(ALL_TYPE_FILTER_ID)}
              >
                Все
              </button>
              {typeTabs.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  className={`${styles['category-tab']} ${
                    activeTypeId === type.id ? styles['category-tab--active'] : ''
                  }`}
                  onClick={() => setActiveTypeId(type.id)}
                >
                  {type.name}
                </button>
              ))}
            </div>

            {flowers.length === 0 ? (
              <div className={styles['picker-empty']}>
                Ассортимент пока пуст — создайте первый товар кнопкой «Новый товар»
                или сохраните только выручку.
              </div>
            ) : filteredCatalogFlowers.length === 0 ? (
              <div className={styles['picker-empty']}>
                По вашему запросу ничего не найдено
              </div>
            ) : (
              <div
                className={`${styles['catalog-grid']} ${
                  viewMode === 'list' ? styles['catalog-grid--list'] : ''
                }`}
              >
                {visibleCatalogFlowers.map((flower) => (
                  <ArchiveProductCard
                    key={flower.id}
                    flower={flower}
                    isSelected={selectedIds.has(flower.id)}
                    viewMode={viewMode}
                    onToggle={handleToggleProduct}
                  />
                ))}
                <ListFooter
                  sentinelRef={sentinelRef}
                  hasMore={hasMore}
                  onShowMore={loadMore}
                  visibleCount={visibleCount}
                  total={total}
                />
              </div>
            )}
          </section>

          <section className={styles.card} aria-labelledby="archive-list-title">
            <div className={styles['list-head']}>
            <h2 id="archive-list-title" className={styles['card__title']}>
              <Receipt size={18} /> Внесённые архивные записи
            </h2>
            {archivedSales.length > 0 && (
              <span className={styles['list-count']}>{archivedSales.length}</span>
            )}
          </div>

          {archivedSales.length === 0 ? (
            <div className={styles['list-empty']}>
              Архивных записей пока нет. Внесите первую выручку в форме.
            </div>
          ) : (
            <ul className={styles['archive-list']}>
              {archivedSales.map((record) => {
                const composition = formatOperationComposition(record.items);
                const hasItems = (record.items?.length ?? 0) > 0;

                return (
                  <li
                    key={record.id}
                    className={`${styles['archive-item']} ${
                      record.id === editingRecordId ? styles['archive-item--editing'] : ''
                    }`}
                  >
                    <Link
                      href={`/history/${record.id}`}
                      className={styles['archive-item__main']}
                    >
                      <span className={styles['archive-item__date']}>
                        {formatDate(record.date)}
                      </span>
                      <span
                        className={`${styles['archive-item__composition']} ${
                          composition ? '' : styles['archive-item__composition--empty']
                        }`}
                      >
                        {composition || 'Только выручка · без детализации'}
                      </span>
                      <span className={styles['archive-item__meta']}>
                        {hasItems && <span>{record.itemsCount} шт. · </span>}
                        {formatMoney(record.amount)}
                      </span>
                    </Link>
                    <div className={styles['archive-item__actions']}>
                      <button
                        type="button"
                        className={styles['icon-btn']}
                        onClick={() => handleStartEdit(record)}
                        title="Изменить запись"
                        aria-label="Изменить архивную запись"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className={`${styles['icon-btn']} ${styles['icon-btn--danger']}`}
                        onClick={() => setPendingDeleteSaleId(record.id)}
                        title="Удалить запись"
                        aria-label="Удалить архивную запись"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          </section>
        </div>
      </div>

      <Modal
        isOpen={isProductModalOpen}
        onClose={handleCloseProductModal}
        title="Новый товар для архива"
      >
        <form className={styles['product-form']} onSubmit={handleCreateProduct}>
          <Input
            label="Наименование"
            id="archive-product-name"
            value={productForm.name}
            onChange={(event) =>
              setProductForm({ ...productForm, name: event.target.value })
            }
            required
          />
          <Select
            label="Тип продукта"
            id="archive-product-type"
            placeholder="Выберите тип"
            options={typeOptions}
            value={productForm.typeId}
            onChange={(nextTypeId) =>
              setProductForm({ ...productForm, typeId: nextTypeId })
            }
            required
          />
          <div className={styles['product-form__row']}>
            <Input
              label="Цена продажи (₽)"
              id="archive-product-price"
              type="text"
              inputMode="numeric"
              value={productForm.price}
              onChange={(event) =>
                setProductForm({
                  ...productForm,
                  price: sanitizeNumericInput(event.target.value),
                })
              }
              required
            />
            <Input
              label="Цена закупки (₽, необязательно)"
              id="archive-product-purchase-price"
              type="text"
              inputMode="numeric"
              value={productForm.purchasePrice}
              onChange={(event) =>
                setProductForm({
                  ...productForm,
                  purchasePrice: sanitizeNumericInput(event.target.value),
                })
              }
            />
          </div>
          <p className={styles.hint}>
            Товар появится в ассортименте. Если закупочная цена неизвестна, оставьте поле
            пустым — продажа сохранится только с ценой продажи.
          </p>
          <div className={styles['modal-actions']}>
            <button
              type="button"
              className={styles['btn-secondary']}
              onClick={handleCloseProductModal}
            >
              Отмена
            </button>
            <button type="submit" className={styles['btn-primary']}>
              Создать и добавить
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={pendingDeleteSale !== null}
        title="Удалить архивную запись?"
        description={
          pendingDeleteSale
            ? `Запись от ${formatDate(pendingDeleteSale.date)} на сумму ${
                formatMoney(pendingDeleteSale.amount)
              } будет удалена. Остатки склада не изменятся.`
            : undefined
        }
        confirmLabel="Удалить"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteSaleId(null)}
      />
    </div>
  );
}
