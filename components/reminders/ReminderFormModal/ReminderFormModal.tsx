'use client';

import { useMemo, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { Button } from '../../ui/button';
import { Counter } from '../../ui/Counter/Counter';
import { Input } from '../../ui/Input/Input';
import { Modal } from '../../ui/Modal/Modal';
import { SearchInput } from '../../ui/SearchInput/SearchInput';
import { Flower, Reminder, ReminderItem, ReminderOffsetDays } from '../../../lib/types';
import { buildProductSuggestions } from '../../../lib/utils/product-search';
import {
  formatReminderDate,
  formatReminderOffset,
} from '../../../lib/utils/reminders';
import {
  DEFAULT_REMINDER_OFFSET_DAYS,
  DEFAULT_REMINDER_TIME,
  REMINDER_OFFSET_OPTIONS,
} from '../../../shared/constants/notifications';
import styles from './ReminderFormModal.module.css';

export interface ReminderFormValues {
  title: string;
  date: string;
  time: string;
  offsetDays: ReminderOffsetDays;
  items: ReminderItem[];
}

interface ReminderFormModalProps {
  reminder: Reminder | null;
  initialDate: string;
  flowers: Flower[];
  onClose: () => void;
  onSave: (values: ReminderFormValues) => void;
  onDelete?: (reminder: Reminder) => void;
}

export const ReminderFormModal = ({
  reminder,
  initialDate,
  flowers,
  onClose,
  onSave,
  onDelete,
}: ReminderFormModalProps) => {
  const [title, setTitle] = useState(reminder?.title ?? '');
  const [time, setTime] = useState(reminder?.time ?? DEFAULT_REMINDER_TIME);
  const date = reminder?.date ?? initialDate;
  const [offsetDays, setOffsetDays] = useState<ReminderOffsetDays>(
    reminder?.offsetDays ?? DEFAULT_REMINDER_OFFSET_DAYS,
  );
  const [items, setItems] = useState<ReminderItem[]>(reminder?.items ?? []);
  const [productQuery, setProductQuery] = useState('');

  const availableFlowers = useMemo(() => {
    const selectedIds = new Set(items.map((item) => item.flowerId));

    return flowers.filter((flower) => !selectedIds.has(flower.id));
  }, [flowers, items]);

  const productSuggestions = useMemo(() => {
    return buildProductSuggestions(availableFlowers, productQuery, {
      limit: 8,
      getHint: (flower) => `${flower.price} ₽`,
    });
  }, [availableFlowers, productQuery]);

  const addFlower = (flowerId: string) => {
    const flower = availableFlowers.find((item) => item.id === flowerId);
    if (!flower) return;

    setItems((previous) => [
      ...previous,
      {
        flowerId: flower.id,
        name: flower.name,
        quantity: 1,
        price: flower.price,
      },
    ]);
    setProductQuery('');
  };

  const updateQuantity = (index: number, quantity: number) => {
    setItems((previous) => previous.map((item, itemIndex) => {
      return itemIndex === index ? { ...item, quantity } : item;
    }));
  };

  const removeItem = (index: number) => {
    setItems((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
  };

  const isSubmitDisabled = items.length === 0 || !date || !time;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitDisabled) return;

    onSave({
      title: title.trim(),
      date,
      time,
      offsetDays,
      items,
    });
  };

  const hintDate = date ? ` на ${formatReminderDate(date)}` : '';

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={reminder ? 'Редактировать отложенный заказ' : 'Отложенный заказ'}
      size="large"
    >
      <form className={styles.form} onSubmit={handleSubmit}>
        <Input
          label="Название заказа"
          id="reminder-title"
          value={title}
          placeholder="Например, заказ на свадьбу"
          onChange={(event) => setTitle(event.target.value)}
        />

        <div className={styles['form__row']}>
          <div className={styles['static-field']}>
            <span className={styles['static-field__label']}>Дата заказа</span>
            <span className={styles['static-field__value']}>
              {formatReminderDate(date)}
            </span>
          </div>
          <Input
            label="Время напоминания"
            id="reminder-time"
            type="time"
            required
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </div>

        <div className={styles.section}>
          <span className={styles['section__label']}>Когда напомнить</span>
          <div className={styles.offsets}>
            {REMINDER_OFFSET_OPTIONS.map((option) => {
              const isActive = offsetDays === option.days;

              return (
                <button
                  key={option.days}
                  type="button"
                  className={`${styles.offset} ${isActive ? styles['offset--active'] : ''}`}
                  aria-pressed={isActive}
                  onClick={() => setOffsetDays(option.days)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          {date && time && (
            <p className={styles.hint}>
              Напомним {formatReminderOffset(offsetDays)} в {time}{hintDate}
            </p>
          )}
        </div>

        <div className={styles.section}>
          <span className={styles['section__label']}>Ассортимент заказа</span>
          <SearchInput
            value={productQuery}
            onChange={setProductQuery}
            suggestions={productSuggestions}
            onSuggestionSelect={(suggestion) => addFlower(suggestion.id)}
            placeholder="Найти товар и добавить в заказ..."
            ariaLabel="Товар для заказа"
          />
          {items.length === 0 ? (
            <p className={styles.empty}>
              Добавьте хотя бы один товар из ассортимента — он появится в напоминании.
            </p>
          ) : (
            <ul className={styles.items}>
              {items.map((item, index) => (
                <li key={item.flowerId} className={styles.item}>
                  <div className={styles['item__info']}>
                    <span className={styles['item__name']}>{item.name}</span>
                    <span className={styles['item__price']}>{item.price} ₽ / шт.</span>
                  </div>
                  <div className={styles['item__controls']}>
                    <Counter
                      value={item.quantity}
                      max={9999}
                      onChange={(value) => updateQuantity(index, value)}
                    />
                    <button
                      type="button"
                      className={styles['item__remove']}
                      aria-label={`Убрать ${item.name}`}
                      title="Убрать товар"
                      onClick={() => removeItem(index)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={styles.footer}>
          {reminder && onDelete && (
            <Button
              type="button"
              variant="outline"
              className={styles.delete}
              onClick={() => onDelete(reminder)}
            >
              <Trash2 />
              Удалить
            </Button>
          )}
          <div className={styles['footer__actions']}>
            <Button type="button" variant="outline" onClick={onClose}>
              Отмена
            </Button>
            <Button type="submit" disabled={isSubmitDisabled}>
              Сохранить
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
