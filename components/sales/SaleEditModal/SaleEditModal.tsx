'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '../../ui/button';
import { Counter } from '../../ui/Counter/Counter';
import { Modal } from '../../ui/Modal/Modal';
import { NumberInput } from '../../ui/NumberInput/NumberInput';
import { SearchInput } from '../../ui/SearchInput/SearchInput';
import { Flower, OperationItem, OperationRecord, PaymentMethod } from '../../../lib/types';
import { applyDiscountPercent } from '../../../lib/utils/discount';
import { formatDate, formatDateTime, formatMoney } from '../../../lib/utils/format';
import { buildProductSuggestions } from '../../../lib/utils/product-search';
import {
  calculateSaleTotals,
  resolveSaleBasePrice,
  resolveSaleDiscountPercent,
} from '../../../lib/utils/sale-adjustments';
import { SALE_DISCOUNT_PERCENTS } from '../../../shared/constants/cart';
import styles from './SaleEditModal.module.css';

interface SaleEditModalProps {
  record: OperationRecord;
  flowers: Flower[];
  onClose: () => void;
  onSave: (
    recordId: string,
    items: OperationItem[],
    discountPercent: number,
    paymentMethod?: PaymentMethod,
  ) => void;
}

const PAYMENT_METHOD_OPTIONS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Наличные' },
  { value: 'noncash', label: 'Безналичные' },
];

export const SaleEditModal = ({ record, flowers, onClose, onSave }: SaleEditModalProps) => {
  const initialDiscount = resolveSaleDiscountPercent(record, flowers);
  const [discountPercent, setDiscountPercent] = useState(initialDiscount);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | undefined>(
    record.paymentMethod,
  );
  const [items, setItems] = useState<OperationItem[]>(() =>
    (record.items ?? []).map((item) => ({
      ...item,
      basePrice: resolveSaleBasePrice(item, initialDiscount, flowers),
    })),
  );
  const [productQuery, setProductQuery] = useState('');
  const [selectedFlowerId, setSelectedFlowerId] = useState('');

  const getBasePrice = (item: OperationItem) => item.basePrice ?? item.price;
  const availableFlowers = flowers.filter(
    (flower) => !items.some((item) => item.id === flower.id),
  );
  const productSuggestions = buildProductSuggestions(availableFlowers, productQuery, {
    limit: 10,
    getHint: (flower) => formatMoney(flower.price),
  });
  const pricedItems = items.map((item) => ({
    ...item,
    price: applyDiscountPercent(getBasePrice(item), discountPercent),
  }));
  const totals = calculateSaleTotals(pricedItems);
  const subtotal = items.reduce(
    (sum, item) => sum + getBasePrice(item) * item.quantity,
    0,
  );
  const discountAmount = subtotal - totals.amount;

  const updateItem = (index: number, updates: Partial<OperationItem>) => {
    setItems((previous) => previous.map((item, itemIndex) => {
      return itemIndex === index ? { ...item, ...updates } : item;
    }));
  };

  const removeItem = (index: number) => {
    setItems((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
  };

  const addFlower = () => {
    const flower = flowers.find((item) => item.id === selectedFlowerId);
    if (!flower) return;

    setItems((previous) => [
      ...previous,
      {
        id: flower.id,
        name: flower.name,
        quantity: 1,
        price: flower.price,
        basePrice: flower.price,
        purchasePrice: flower.purchasePrice || 0,
        details: flower.description || undefined,
        typeId: flower.typeId,
      },
    ]);
    setProductQuery('');
    setSelectedFlowerId('');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextItems = items
      .filter((item) => item.quantity > 0)
      .map((item) => {
        const basePrice = Math.max(0, getBasePrice(item));

        return {
          ...item,
          basePrice,
          price: applyDiscountPercent(basePrice, discountPercent),
        };
      });

    if (nextItems.length === 0) return;

    onSave(record.id, nextItems, discountPercent, paymentMethod);
  };

  return (
    <Modal isOpen onClose={onClose} title="Редактировать продажу" size="large">
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.meta}>
          <span>
            {record.isArchived ? 'Архивная продажа' : 'Продажа'} от{' '}
            {record.isArchived ? formatDate(record.date) : formatDateTime(record.date)}
          </span>
          {record.employeeName && <span>Сотрудник: {record.employeeName}</span>}
        </div>

        {items.length === 0 ? (
          <p className={styles.empty}>В продаже нет позиций. Добавьте товар из каталога.</p>
        ) : (
          <ul className={styles.list}>
            {items.map((item, index) => (
              <li key={`${item.id}-${index}`} className={styles.item}>
                <div className={styles['item__info']}>
                  <span className={styles['item__name']}>{item.name}</span>
                  <span className={styles['item__sum']}>
                    {formatMoney(pricedItems[index].price * item.quantity)}
                  </span>
                </div>
                <div className={styles['item__controls']}>
                  <NumberInput
                    value={getBasePrice(item)}
                    onChange={(value) => updateItem(index, { basePrice: value })}
                    className={styles['price-input']}
                    aria-label={`Цена ${item.name}`}
                    title={discountPercent > 0 ? 'Цена без скидки' : undefined}
                  />
                  <span className={styles['price-unit']}>₽</span>
                  <Counter
                    value={item.quantity}
                    max={9999}
                    onChange={(value) => updateItem(index, { quantity: value })}
                  />
                  <button
                    type="button"
                    className={styles['remove-btn']}
                    onClick={() => removeItem(index)}
                    aria-label={`Убрать ${item.name}`}
                    title="Убрать позицию"
                  >
                    <X size={16} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className={styles['add-row']}>
          <SearchInput
            className={styles.search}
            value={productQuery}
            onChange={(value) => {
              setProductQuery(value);
              setSelectedFlowerId('');
            }}
            suggestions={productSuggestions}
            onSuggestionSelect={(suggestion) => setSelectedFlowerId(suggestion.id)}
            placeholder="Найти товар для добавления..."
            ariaLabel="Товар для добавления"
          />
          <button
            type="button"
            className={styles['add-btn']}
            disabled={!selectedFlowerId}
            onClick={addFlower}
          >
            <Plus size={16} /> Добавить
          </button>
        </div>

        <div className={styles.payment}>
          <span className={styles['payment__label']}>Способ оплаты</span>
          <div className={styles['payment__options']}>
            {PAYMENT_METHOD_OPTIONS.map((option) => {
              const isActive = paymentMethod === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  className={`${styles['payment__btn']} ${
                    isActive ? styles['payment__btn--active'] : ''
                  }`}
                  aria-pressed={isActive}
                  onClick={() => setPaymentMethod(option.value)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.discount}>
          <span className={styles['discount__label']}>Скидка на чек</span>
          <div className={styles['discount__options']}>
            <button
              type="button"
              className={`${styles['discount__btn']} ${
                discountPercent === 0 ? styles['discount__btn--active'] : ''
              }`}
              aria-pressed={discountPercent === 0}
              aria-label="Без скидки"
              title="Без скидки"
              onClick={() => setDiscountPercent(0)}
            >
              Без скидки
            </button>
            {SALE_DISCOUNT_PERCENTS.map((percent) => {
              const isActive = discountPercent === percent;

              return (
                <button
                  key={percent}
                  type="button"
                  className={`${styles['discount__btn']} ${
                    isActive ? styles['discount__btn--active'] : ''
                  }`}
                  aria-pressed={isActive}
                  aria-label={`Скидка ${percent}%`}
                  title={`Применить скидку ${percent}%`}
                  onClick={() => setDiscountPercent(percent)}
                >
                  {percent}%
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.totals}>
            {discountPercent > 0 && (
              <div className={styles['discount-row']}>
                <span>Без скидки:</span>
                <span>{formatMoney(subtotal)}</span>
              </div>
            )}
            {discountPercent > 0 && (
              <div className={`${styles['discount-row']} ${styles['discount-row--saving']}`}>
                <span>Скидка {discountPercent}%:</span>
                <span>−{formatMoney(discountAmount)}</span>
              </div>
            )}
            <div className={styles.total}>
              <span>Итого: {totals.itemsCount} шт.</span>
              <span>{formatMoney(totals.amount)}</span>
            </div>
          </div>
          <div className={styles.actions}>
            <Button type="button" variant="outline" onClick={onClose}>
              Отмена
            </Button>
            <Button type="submit" disabled={items.length === 0}>
              Сохранить
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
