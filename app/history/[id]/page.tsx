'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Package, Receipt } from 'lucide-react';
import { useIsHydrated } from '../../../lib/hooks/useIsHydrated';
import { historyService, subscribeToHistory } from '../../../lib/services/history';
import { OperationRecord } from '../../../lib/types';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatPaymentMethod,
} from '../../../lib/utils/format';
import styles from './page.module.css';

const EMPTY_ARRAY: OperationRecord[] = [];

const isSupportedOperation = (record: OperationRecord | undefined): record is OperationRecord => {
  return record !== undefined && (record.type === 'sale' || record.type === 'purchase');
};

export default function OperationDetailsPage() {
  const params = useParams<{ id: string }>();
  const recordId = typeof params.id === 'string' ? params.id : '';
  const isHydrated = useIsHydrated();

  useSyncExternalStore(
    subscribeToHistory,
    () => historyService.getHistory(),
    () => EMPTY_ARRAY
  );

  if (!isHydrated) {
    return (
      <div className={styles.page}>
        <div className={styles.state}>Загрузка операции...</div>
      </div>
    );
  }

  const foundRecord = recordId ? historyService.getRecordById(recordId) : undefined;
  const record = isSupportedOperation(foundRecord) ? foundRecord : undefined;

  if (!record) {
    return (
      <div className={styles.page}>
        <div className={styles.state}>
          <h1 className={styles.notFound__title}>Операция не найдена</h1>
          <p className={styles.notFound__text}>
            Возможно, запись была удалена или идентификатор указан неверно.
          </p>
          <Link href="/history" className={styles.notFound__link}>
            К истории операций
          </Link>
        </div>
      </div>
    );
  }

  const isSale = record.type === 'sale';
  const operationLabel = isSale ? 'Продажа' : 'Закупка';
  const displayDate = record.isArchived ? formatDate(record.date) : formatDateTime(record.date);
  const items = record.items ?? [];
  const hasItems = items.length > 0;
  const hasCostData = isSale && items.some((item) => typeof item.purchasePrice === 'number');
  const cost = items.reduce((sum, item) => sum + (item.purchasePrice ?? 0) * item.quantity, 0);
  const profit = record.amount - cost;
  const backHref = `/history?tab=${isSale ? 'sales' : 'purchases'}`;

  return (
    <div className={styles.page}>
      <Link href={backHref} className={styles['back-link']}>
        <ArrowLeft size={18} /> Назад к истории
      </Link>

      <section className={styles.card}>
        <div className={styles.header}>
          <div className={styles['header__main']}>
            <span
              className={`${styles.icon} ${isSale ? styles['icon--sale'] : styles['icon--purchase']}`}
            >
              {isSale ? <Receipt size={24} /> : <Package size={24} />}
            </span>
            <div>
              <div className={styles.badges}>
                <span
                  className={`${styles.badge} ${isSale ? styles['badge--sale'] : styles['badge--purchase']}`}
                >
                  {operationLabel}
                </span>
                {record.isArchived && (
                  <span className={`${styles.badge} ${styles['badge--archive']}`}>Архив</span>
                )}
              </div>
              <h1 className={styles.title}>Операция №{record.id.slice(0, 8)}</h1>
              <div className={styles.date}>{displayDate}</div>
            </div>
          </div>
          <div className={styles.total}>{formatMoney(record.amount)}</div>
        </div>

        <div className={styles.meta}>
          <div className={styles['meta__item']}>
            <span className={styles['meta__label']}>Тип операции</span>
            <span className={styles['meta__value']}>{operationLabel}</span>
          </div>
          {isSale && (
            <div className={styles['meta__item']}>
              <span className={styles['meta__label']}>Способ оплаты</span>
              <span className={styles['meta__value']}>
                {formatPaymentMethod(record.paymentMethod)}
              </span>
            </div>
          )}
          <div className={styles['meta__item']}>
            <span className={styles['meta__label']}>
              {record.isArchived ? 'Дата' : 'Дата и время'}
            </span>
            <span className={styles['meta__value']}>{displayDate}</span>
          </div>
          <div className={styles['meta__item']}>
            <span className={styles['meta__label']}>Количество единиц</span>
            <span className={styles['meta__value']}>
              {record.isArchived && !hasItems ? '—' : `${record.itemsCount} шт.`}
            </span>
          </div>
          <div className={styles['meta__item']}>
            <span className={styles['meta__label']}>Позиций</span>
            <span className={styles['meta__value']}>{hasItems ? items.length : '—'}</span>
          </div>
          <div className={styles['meta__item']}>
            <span className={styles['meta__label']}>Сотрудник</span>
            <span className={styles['meta__value']}>{record.employeeName || '—'}</span>
          </div>
        </div>
      </section>

      <section className={styles.card}>
        <h2 className={styles['section-title']}>Позиции операции</h2>
        {!hasItems ? (
          <div className={styles.note}>
            {record.isArchived
              ? 'В архиве указана только общая выручка за день — детализация по товарам не заполнена.'
              : 'Детализация позиций для этой операции недоступна.'}
          </div>
        ) : (
          <div className={styles['table-wrapper']}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles['table__head']}>Наименование</th>
                  <th className={`${styles['table__head']} ${styles['table__head--right']}`}>
                    Цена за ед.
                  </th>
                  <th className={`${styles['table__head']} ${styles['table__head--right']}`}>
                    Кол-во
                  </th>
                  <th className={`${styles['table__head']} ${styles['table__head--right']}`}>
                    Сумма
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={`${item.id}-${index}`} className={styles['table__row']}>
                    <td className={styles['table__cell']}>
                      <div className={styles['item-name']}>{item.name}</div>
                      {item.details && <div className={styles['item-details']}>{item.details}</div>}
                    </td>
                    <td className={`${styles['table__cell']} ${styles['table__cell--right']}`}>
                      {formatMoney(item.price)}
                    </td>
                    <td className={`${styles['table__cell']} ${styles['table__cell--right']}`}>
                      {item.quantity} шт.
                    </td>
                    <td
                      className={`${styles['table__cell']} ${styles['table__cell--right']} ${styles['item-total']}`}
                    >
                      {formatMoney(item.price * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {hasCostData && (
        <section className={styles.card}>
          <h2 className={styles['section-title']}>Финансовый итог</h2>
          <div className={styles.finance}>
            <div className={styles['finance__row']}>
              <span className={styles['finance__label']}>Выручка</span>
              <span>{formatMoney(record.amount)}</span>
            </div>
            <div className={styles['finance__row']}>
              <span className={styles['finance__label']}>Себестоимость</span>
              <span>{formatMoney(cost)}</span>
            </div>
            <div
              className={`${styles['finance__row']} ${styles['finance__row--total']}`}
            >
              <span className={styles['finance__label']}>Прибыль</span>
              <span
                className={
                  profit >= 0
                    ? styles['finance__value--profit']
                    : styles['finance__value--loss']
                }
              >
                {formatMoney(profit)}
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
