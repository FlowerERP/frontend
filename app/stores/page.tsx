'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, MapPin, Pencil, Plus, Store as StoreIcon, Trash2 } from 'lucide-react';
import { Input } from '../../components/ui/Input/Input';
import { Button } from '../../components/ui/button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog/ConfirmDialog';
import { StoreEditModal } from '../../components/stores/StoreEditModal';
import { addStore, deleteStore } from '../../lib/services/stores';
import { Store } from '../../lib/types';
import { formatDateTime } from '../../lib/utils/format';
import { useUser } from '../../providers/UserProvider';
import { useToast } from '../../providers/ToastProvider';

export default function StoresPage() {
  const { user, stores, activeStoreId, setActiveStore } = useUser();
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Store | null>(null);
  const hasStores = stores.length > 0;

  const handleAddStore = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setNameError(null);

    if (!name.trim()) {
      setNameError('Укажите название магазина');
      return;
    }

    setIsSubmitting(true);
    try {
      addStore({ ownerId: user.id, name, address });
      setName('');
      setAddress('');
      showToast('Магазин добавлен', 'success');
    } catch (error) {
      setNameError(error instanceof Error ? error.message : 'Не удалось добавить магазин');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteStore = () => {
    if (!deleteTarget) return;

    try {
      deleteStore(deleteTarget.id);
      showToast('Магазин удалён', 'info');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Не удалось удалить магазин', 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold sm:text-2xl">
          <StoreIcon className="size-6 shrink-0" /> {hasStores ? 'Магазины' : 'Создайте свой первый магазин'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {hasStores
            ? 'Добавляйте магазины, переключайте активный и открывайте страницу магазина.'
            : 'Для начала работы добавьте свой первый магазин — после этого станут доступны продажи, закупки, склад и статистика.'}
        </p>
      </div>

      <form
        onSubmit={handleAddStore}
        className={`flex flex-col gap-4 rounded-lg border bg-card p-4 sm:p-5 ${
          hasStores ? '' : 'border-primary'
        }`}
        noValidate
      >
        <h2 className="text-base font-medium">{hasStores ? 'Новый магазин' : 'Первый магазин'}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Input
              label="Название"
              id="store-name"
              placeholder="Например, «Цветы на Арбате»"
              value={name}
              autoFocus={!hasStores}
              onChange={(event) => setName(event.target.value)}
            />
            {nameError && <p className="text-xs text-destructive">{nameError}</p>}
          </div>
          <Input
            label="Адрес (необязательно)"
            id="store-address"
            placeholder="ул. Арбат, 10"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
          />
        </div>
        <div>
          <Button type="submit" disabled={isSubmitting}>
            <Plus /> {hasStores ? 'Добавить магазин' : 'Создать магазин'}
          </Button>
        </div>
      </form>

      {hasStores && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">Мои магазины</h2>
            <span className="text-xs text-muted-foreground">Всего: {stores.length}</span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {stores.map((store) => {
              const isActive = store.id === activeStoreId;

              return (
                <article
                  key={store.id}
                  className={`relative flex flex-col gap-4 rounded-lg border bg-card p-4 transition-colors hover:border-primary/60 sm:p-5 ${
                    isActive ? 'border-primary' : ''
                  }`}
                >
                  <Link
                    href={`/stores/${store.id}`}
                    tabIndex={-1}
                    aria-label={`Открыть магазин ${store.name}`}
                    className="absolute inset-0 rounded-lg"
                  />

                  <div className="pointer-events-none flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-base font-semibold">{store.name}</h3>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                            <CheckCircle2 className="size-3" /> Активный
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3" />
                        {store.address || 'Адрес не указан'}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Создан: {formatDateTime(store.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="relative z-10 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingStore(store)}
                    >
                      <Pencil /> Редактировать
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isActive}
                      onClick={() => setActiveStore(store.id)}
                    >
                      Сделать активным
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => setDeleteTarget(store)}
                    >
                      <Trash2 /> Удалить
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {editingStore && (
        <StoreEditModal
          key={editingStore.id}
          store={editingStore}
          onClose={() => setEditingStore(null)}
        />
      )}

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Удалить магазин?"
        description={
          deleteTarget
            ? `Магазин «${deleteTarget.name}» и все его данные будут удалены без возможности восстановления.`
            : undefined
        }
        confirmLabel="Удалить"
        onConfirm={handleDeleteStore}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
