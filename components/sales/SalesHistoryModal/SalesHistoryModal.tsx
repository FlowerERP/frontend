'use client';

import { Pencil, Trash2 } from 'lucide-react';
import { Modal } from '../../ui/Modal/Modal';
import { Flower, OperationRecord } from '../../../lib/types';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatOperationComposition,
  formatPaymentMethod,
} from '../../../lib/utils/format';
import { resolveSaleDiscountPercent } from '../../../lib/utils/sale-adjustments';
import styles from './SalesHistoryModal.module.css';

interface SalesHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  sales: OperationRecord[];
  flowers: Flower[];
  onEdit: (record: OperationRecord) => void;
  onDelete: (record: OperationRecord) => void;
}

export const SalesHistoryModal = ({
  isOpen,
  onClose,
  sales,
  flowers,
  onEdit,
  onDelete,
}: SalesHistoryModalProps) => {
  if (!isOpen) return null;

  return (
    <Modal isOpen onClose={onClose} title="История продаж" size="large">
      <div className={styles.modal}>
        {sales.length === 0 ? (
          <p className={styles.empty}>Продаж пока нет.</p>
        ) : (
          <ul className={styles.list}>
            {sales.map((record) => {
              const composition = formatOperationComposition(record.items);
              const discountPercent = resolveSaleDiscountPercent(record, flowers);

              return (
                <li key={record.id} className={styles.item}>
                  <div className={styles['item__main']}>
                    <div className={styles['item__header']}>
                      <span className={styles['item__date']}>
                        {record.isArchived ? formatDate(record.date) : formatDateTime(record.date)}
                      </span>
                      <span className={styles['item__amount']}>{formatMoney(record.amount)}</span>
                    </div>
                    {composition && <div className={styles['item__composition']}>{composition}</div>}
                    <div className={styles['item__meta']}>
                      {record.itemsCount > 0 ? (
                        <span>{record.itemsCount} шт.</span>
                      ) : record.isArchived ? (
                        <span>Без детализации</span>
                      ) : null}
                      {record.isArchived && <span>Архив</span>}
                      <span>Оплата: {formatPaymentMethod(record.paymentMethod)}</span>
                      {discountPercent > 0 ? (
                        <span>Скидка: {discountPercent}%</span>
                      ) : null}
                      {record.employeeName && <span>Сотрудник: {record.employeeName}</span>}
                    </div>
                  </div>
                  <div className={styles['item__actions']}>
                    {!record.isArchived && (
                      <button
                        type="button"
                        className={styles['icon-btn']}
                        onClick={() => onEdit(record)}
                        title="Изменить продажу"
                        aria-label="Изменить продажу"
                      >
                        <Pencil size={16} />
                      </button>
                    )}
                    <button
                      type="button"
                      className={`${styles['icon-btn']} ${styles['icon-btn--danger']}`}
                      onClick={() => onDelete(record)}
                      title="Удалить продажу"
                      aria-label="Удалить продажу"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
};
