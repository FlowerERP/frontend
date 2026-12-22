'use client';

import { useState } from 'react';
import { Modal } from '../ui/Modal/Modal';
import { Input } from '../ui/Input/Input';
import { Button } from '../ui/button';
import { updateStore } from '../../lib/services/stores';
import { Store } from '../../lib/types';
import { useToast } from '../../providers/ToastProvider';

interface StoreEditModalProps {
  store: Store;
  onClose: () => void;
}

export const StoreEditModal = ({ store, onClose }: StoreEditModalProps) => {
  const { showToast } = useToast();
  const [name, setName] = useState(store.name);
  const [address, setAddress] = useState(store.address ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setNameError(null);

    if (!name.trim()) {
      setNameError('Укажите название магазина');

      return;
    }

    setIsSubmitting(true);
    try {
      updateStore(store.id, { name, address });
      showToast('Магазин обновлён', 'success');
      onClose();
    } catch (error) {
      setNameError(error instanceof Error ? error.message : 'Не удалось сохранить магазин');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title="Редактировать магазин">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Input
            label="Название"
            id={`edit-store-name-${store.id}`}
            placeholder="Например, «Цветы на Арбате»"
            value={name}
            autoFocus
            onChange={(event) => setName(event.target.value)}
          />
          {nameError && <p className="text-xs text-destructive">{nameError}</p>}
        </div>
        <Input
          label="Адрес (необязательно)"
          id={`edit-store-address-${store.id}`}
          placeholder="ул. Арбат, 10"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            Сохранить изменения
          </Button>
        </div>
      </form>
    </Modal>
  );
};
