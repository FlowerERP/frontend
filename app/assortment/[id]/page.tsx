'use client';

import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Camera,
  Clock,
  Info,
  Save,
  TrendingUp,
} from 'lucide-react';
import {
  AreaChartComponent,
  type AreaConfig,
  type ChartConfig,
} from 'shadcn-chart';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog/ConfirmDialog';
import { Input } from '../../../components/ui/Input/Input';
import { Label } from '../../../components/ui/label';
import { Select } from '../../../components/ui/Select/Select';
import { useIsHydrated } from '../../../lib/hooks/useIsHydrated';
import { flowerService, subscribeToFlowers } from '../../../lib/services/flowers';
import { historyService, subscribeToHistory } from '../../../lib/services/history';
import {
  BOUQUET_TYPE_ID,
  isFavoritesTypeId,
  subscribeToTypes,
  typeService,
} from '../../../lib/services/types';
import { Flower, OperationRecord, ProductType } from '../../../lib/types';
import { sanitizeNumericInput } from '../../../lib/utils/numeric';
import { formatDateTime, formatMoney } from '../../../lib/utils/format';
import { buildProductHourlySales } from '../../../lib/utils/product-sales';
import { EMBEDDED_CHART_CLASS } from '@/shared/constants/chart';
import { useToast } from '../../../providers/ToastProvider';
import styles from './page.module.css';

const EMPTY_FLOWERS: Flower[] = [];
const EMPTY_TYPES: ProductType[] = [];
const EMPTY_HISTORY: OperationRecord[] = [];

const hourlySalesConfig = {
  quantity: { label: 'Продано, шт', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const hourlySalesAreas: AreaConfig[] = [
  {
    dataKey: 'quantity',
    fill: 'url(#fillquantity)',
    stroke: 'var(--chart-1)',
    type: 'monotone',
    fillOpacity: 1,
  },
];

const formatHourAxisLabel = (value: string): string => String(value).slice(0, 2);

const normalizeText = (value: string): string => value.replace(/\s+/g, ' ').trim();

const normalizePrice = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return '0';

  const parsed = Number(trimmed.replace(',', '.'));

  return Number.isFinite(parsed) ? String(parsed) : trimmed;
};

interface ProductEditorProps {
  flower: Flower;
  types: ProductType[];
}

const ProductEditor = ({ flower, types }: ProductEditorProps) => {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const history = useSyncExternalStore(
    subscribeToHistory,
    () => historyService.getHistory(),
    () => EMPTY_HISTORY,
  );
  const hourlySales = useMemo(
    () => buildProductHourlySales(history, flower.id),
    [history, flower.id],
  );

  const [name, setName] = useState(flower.name);
  const [description, setDescription] = useState(flower.description);
  const [purchasePrice, setPurchasePrice] = useState(String(flower.purchasePrice ?? 0));
  const [price, setPrice] = useState(String(flower.price));
  const [image, setImage] = useState(flower.image);
  const [formTypeId, setFormTypeId] = useState(flower.typeId || '');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const isDirty =
    normalizeText(name) !== normalizeText(flower.name) ||
    normalizeText(description) !== normalizeText(flower.description) ||
    normalizePrice(purchasePrice) !== normalizePrice(String(flower.purchasePrice ?? 0)) ||
    normalizePrice(price) !== normalizePrice(String(flower.price)) ||
    formTypeId !== (flower.typeId || '') ||
    image !== flower.image;

  const isImageDirty = image !== flower.image;
  const currentTypeName = types.find((type) => type.id === formTypeId)?.name || 'Без типа';
  const numericPrice = Number(price.replace(',', '.')) || 0;
  const numericPurchasePrice = Number(purchasePrice.replace(',', '.')) || 0;
  const margin = numericPrice - numericPurchasePrice;
  const marginPercent =
    numericPurchasePrice > 0 ? Math.round((margin / numericPurchasePrice) * 100) : null;

  const typeOptions = types
    .filter((type) => !isFavoritesTypeId(type.id))
    .map((type) => ({
      value: type.id,
      label: type.name,
      disabled: type.id === BOUQUET_TYPE_ID && formTypeId !== BOUQUET_TYPE_ID,
    }));

  const validateForm = (): string | null => {
    if (!normalizeText(name)) return 'Введите наименование товара';
    if (!price.trim() || !Number.isFinite(Number(price.replace(',', '.'))) || numericPrice <= 0) {
      return 'Укажите корректную цену продажи';
    }
    if (!Number.isFinite(numericPurchasePrice) || numericPurchasePrice < 0) {
      return 'Укажите корректную цену закупки';
    }
    if (!formTypeId) return 'Выберите тип продукта';

    return null;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isDirty) return;

    const error = validateForm();
    if (error) {
      showToast(error, 'error');
      return;
    }

    setIsConfirmOpen(true);
  };

  const handleConfirmSave = () => {
    try {
      flowerService.updateFlower(flower.id, {
        name: name.trim(),
        description: description.trim(),
        price: numericPrice,
        purchasePrice: numericPurchasePrice,
        image,
        typeId: formTypeId,
      });
      window.dispatchEvent(new Event('flowers-updated'));
      showToast('Товар успешно обновлён', 'success');
    } catch (error) {
      console.error('Ошибка сохранения товара:', error);
      showToast('Ошибка при сохранении товара', 'error');
    } finally {
      setIsConfirmOpen(false);
    }
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isHeic =
      file.type === 'image/heic' ||
      file.type === 'image/heif' ||
      file.name.toLowerCase().endsWith('.heic') ||
      file.name.toLowerCase().endsWith('.heif');

    if (!file.type.startsWith('image/') || isHeic) {
      showToast(
        'Формат HEIC/HEIF не поддерживается. Пожалуйста, выберите JPG, PNG или WebP.',
        'error',
      );
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  return (
    <div className={styles.page}>
      <Link href="/assortment" className={styles['back-link']}>
        <ArrowLeft size={18} /> К ассортименту
      </Link>

      <div className={styles.layout}>
        <div className={styles['media-column']}>
          <div className={styles['photo-card']}>
            <div className={styles['photo-frame']}>
              <Image
                src={image}
                alt={name || flower.name}
                fill
                sizes="(max-width: 900px) 100vw, 420px"
                className={styles['photo-image']}
                unoptimized
              />
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className={styles['file-input']}
              onChange={handleImageChange}
            />
            <button
              type="button"
              className={`${styles['photo-upload']} ${
                isImageDirty ? styles['photo-upload--dirty'] : ''
              }`}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera size={16} />
              {isImageDirty ? 'Фото изменено — заменить' : 'Изменить фото'}
            </button>
            <p className={styles['photo-hint']}>JPG, PNG или WebP</p>
          </div>

          <div className={styles['meta-card']}>
            <h2 className={styles['meta-title']}>
              <Info size={18} /> О товаре
            </h2>
            <dl className={styles['meta-list']}>
              <div className={styles['meta-row']}>
                <dt className={styles['meta-label']}>Тип</dt>
                <dd className={styles['meta-value']}>{currentTypeName}</dd>
              </div>
              <div className={styles['meta-row']}>
                <dt className={styles['meta-label']}>Популярность</dt>
                <dd className={styles['meta-value']}>{flower.popularity || 0}</dd>
              </div>
              <div className={styles['meta-row']}>
                <dt className={styles['meta-label']}>Добавлен</dt>
                <dd className={styles['meta-value']}>{formatDateTime(flower.createdAt)}</dd>
              </div>
              <div className={styles['meta-row']}>
                <dt className={styles['meta-label']}>Наценка</dt>
                <dd
                  className={`${styles['meta-value']} ${
                    margin < 0
                      ? styles['meta-value--negative']
                      : margin > 0
                        ? styles['meta-value--positive']
                        : ''
                  }`}
                >
                  <TrendingUp size={14} /> {formatMoney(margin)}
                  {marginPercent !== null ? ` (${marginPercent}%)` : ''}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className={styles['info-column']}>
          <form className={styles['form-card']} onSubmit={handleSubmit}>
            <div className={styles['product-header']}>
              <div className={styles['product-title-wrap']}>
                <span className={styles['product-badge']}>{currentTypeName}</span>
                <h1 className={styles['product-title']}>{name || 'Без названия'}</h1>
                <p className={styles['product-sku']}>
                  Артикул: {flower.id.slice(0, 8).toUpperCase()}
                </p>
              </div>
              <div className={styles['product-price']}>
                <span className={styles['product-price__label']}>Цена продажи</span>
                <span className={styles['product-price__value']}>{formatMoney(numericPrice)}</span>
              </div>
            </div>

            <Input
              label="Название товара"
              id="product-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />

            <div className={styles['price-row']}>
              <Input
                label="Цена закупки (₽)"
                id="product-purchase-price"
                type="text"
                inputMode="numeric"
                value={purchasePrice}
                onChange={(event) => setPurchasePrice(sanitizeNumericInput(event.target.value))}
              />
              <Input
                label="Цена продажи (₽)"
                id="product-price"
                type="text"
                inputMode="numeric"
                value={price}
                onChange={(event) => setPrice(sanitizeNumericInput(event.target.value))}
              />
            </div>

            <Select
              label="Тип продукта"
              id="product-type"
              placeholder="Выберите тип"
              options={typeOptions}
              value={formTypeId}
              disabled={formTypeId === BOUQUET_TYPE_ID}
              onChange={(nextTypeId) => setFormTypeId(nextTypeId)}
            />

            <div className={styles.field}>
              <Label htmlFor="product-description" className={styles['field__label']}>
                Описание
              </Label>
              <textarea
                id="product-description"
                className={styles.textarea}
                rows={4}
                placeholder="Добавьте описание товара"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            {isDirty && (
              <div className={styles['save-bar']}>
                <span className={styles['save-hint']}>Есть несохранённые изменения</span>
                <button type="submit" className={styles['save-button']}>
                  <Save size={18} /> Сохранить изменения
                </button>
              </div>
            )}
          </form>

          <div className={styles['chart-card']}>
            <div className={styles['chart-head']}>
              <h2 className={styles['chart-title']}>
                <Clock size={18} /> Продажи по часам
              </h2>
              <p className={styles['chart-subtitle']}>
                Распределение продаж товара по часам суток за всё время
              </p>
            </div>

            {hourlySales.totalQuantity > 0 ? (
              <>
                <div className={styles['chart-summary']}>
                  <div className={styles['chart-summary__item']}>
                    <span className={styles['chart-summary__label']}>Продано</span>
                    <strong className={styles['chart-summary__value']}>
                      {hourlySales.totalQuantity} шт.
                    </strong>
                  </div>
                  <div className={styles['chart-summary__item']}>
                    <span className={styles['chart-summary__label']}>Выручка</span>
                    <strong className={styles['chart-summary__value']}>
                      {formatMoney(hourlySales.totalRevenue)}
                    </strong>
                  </div>
                  <div className={styles['chart-summary__item']}>
                    <span className={styles['chart-summary__label']}>Пиковый час</span>
                    <strong className={styles['chart-summary__value']}>
                      {hourlySales.peakHour?.label ?? '—'}
                    </strong>
                  </div>
                </div>

                <div className={styles['chart-body']}>
                  <AreaChartComponent
                    data={hourlySales.points}
                    chartConfig={hourlySalesConfig}
                    areas={hourlySalesAreas}
                    xAxisKey="label"
                    xAxisFormatter={formatHourAxisLabel}
                    yAxisConfig={{ hide: true }}
                    variant="gradient"
                    showLegend={false}
                    margin={{ top: 8, right: 12, left: 12, bottom: 0 }}
                    className={EMBEDDED_CHART_CLASS}
                  />
                </div>
              </>
            ) : (
              <div className={styles['chart-empty']}>Продаж этого товара пока не было</div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="Сохранить изменения?"
        description={`Изменения в товаре «${flower.name}» будут сохранены.`}
        confirmLabel="Сохранить"
        cancelLabel="Отмена"
        variant="default"
        onConfirm={handleConfirmSave}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </div>
  );
};

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const flowerId = Array.isArray(params?.id) ? params.id[0] : params?.id ?? '';
  const isHydrated = useIsHydrated();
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

  if (!isHydrated) {
    return (
      <div className={styles.page}>
        <div className={styles.state}>Загрузка товара...</div>
      </div>
    );
  }

  const flower = flowers.find((item) => item.id === flowerId);

  if (!flower) {
    return (
      <div className={styles.page}>
        <div className={styles.state}>
          <h1 className={styles['not-found__title']}>Товар не найден</h1>
          <p className={styles['not-found__text']}>
            Возможно, товар был удалён или ссылка указана неверно.
          </p>
          <Link href="/assortment" className={styles['not-found__link']}>
            К ассортименту
          </Link>
        </div>
      </div>
    );
  }

  return <ProductEditor key={flower.id} flower={flower} types={types} />;
}
