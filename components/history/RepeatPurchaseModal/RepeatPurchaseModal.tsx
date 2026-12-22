'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '../../ui/button';
import { Counter } from '../../ui/Counter/Counter';
import { Modal } from '../../ui/Modal/Modal';
import { Flower, OperationRecord, RequestItem } from '../../../lib/types';
import { formatMoney } from '../../../lib/utils/format';
import styles from './RepeatPurchaseModal.module.css';

interface RepeatPurchaseModalProps {
  record: OperationRecord;
  flowers: Flower[];
  hasActiveRequest: boolean;
  onClose: () => void;
  onConfirm: (items: RequestItem[]) => void;
}

export const RepeatPurchaseModal = ({
  record,
  flowers,
  hasActiveRequest,
  onClose,
  onConfirm,
}: RepeatPurchaseModalProps) => {
  const items = record.items ?? [];
  const [quantities, setQuantities] = useState<number[]>(() =>
    items.map((item) => item.quantity),
  );

  const changeQuantity = (index: number, value: number) => {
    setQuantities((prev) => prev.map((quantity, itemIndex) => {
      return itemIndex === index ? value : quantity;
    }));
  };

  const totalAmount = items.reduce((sum, item, index) => {
    return sum + item.price * (quantities[index] ?? item.quantity);
  }, 0);

  const buildRequestItems = (): RequestItem[] => {
    return items
      .map((item, index) => {
        const flower = flowers.find((flowerItem) => flowerItem.id === item.id);

        return {
          flowerId: item.id,
          name: item.name,
          image: flower?.image ?? '',
          quantity: quantities[index] ?? item.quantity,
          customPrice: item.price,
        };
      })
      .filter((item) => item.quantity > 0 && item.customPrice > 0);
  };

  const validItems = buildRequestItems();
  const canConfirm = validItems.length > 0;

  const handleConfirm = () => {
    if (!canConfirm) return;

    onConfirm(validItems);
  };

  return (
    <Modal isOpen onClose={onClose} title="Повторить закупку" size="large">
      <div className={styles.modal}>
        <div className={styles['modal__header']}>
          <span className={styles['modal__date']}>
            Закупка от {new Date(record.date).toLocaleString('ru-RU')}
          </span>
        </div>

        {hasActiveRequest && (
          <p className={styles['modal__warning']}>
            Активная заявка на закупку уже существует — при подтверждении она будет заменена
            новой.
          </p>
        )}

        {items.length === 0 ? (
          <p className={styles['modal__empty']}>В этой закупке нет сохранённых позиций.</p>
        ) : (
          <ul className={styles.list}>
            {items.map((item, index) => {
              const quantity = quantities[index] ?? item.quantity;

              return (
                <li key={`${item.id}-${index}`} className={styles['list__item']}>
                  <div className={styles['list__info']}>
                    <span className={styles['list__name']}>{item.name}</span>
                    <span className={styles['list__price']}>
                      {formatMoney(item.price)} / шт.
                    </span>
                  </div>
                  <div className={styles['list__controls']}>
                    <Counter
                      value={quantity}
                      onChange={(value) => changeQuantity(index, value)}
                    />
                    <span className={styles['list__sum']}>
                      {formatMoney(item.price * quantity)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className={styles['modal__footer']}>
          <div className={styles['modal__total']}>
            <span>Итого:</span>
            <span>{formatMoney(totalAmount)}</span>
          </div>
          <div className={styles['modal__actions']}>
            <Button type="button" variant="outline" onClick={onClose}>
              Отмена
            </Button>
            <Button type="button" disabled={!canConfirm} onClick={handleConfirm}>
              <RotateCcw /> Создать заявку
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
