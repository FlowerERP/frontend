'use client';

import { useState, useSyncExternalStore, useCallback, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Flower as FlowerIcon, Plus, Pencil, Trash2, Tag, Flower2, X } from 'lucide-react';
import { Flower as FlowerType } from '../../lib/types';
import { flowerService, subscribeToFlowers } from '../../lib/services/flowers';
import { bouquetService, subscribeToBouquets } from '../../lib/services/bouquets';
import { typeService, subscribeToTypes } from '../../lib/services/types';
import { useToast } from '../../providers/ToastProvider';
import { Modal } from '../../components/ui/Modal/Modal';
import { Input } from '../../components/ui/Input/Input';
import { Select } from '../../components/ui/Select/Select';
import { FileInput } from '../../components/ui/FileInput/FileInput';
import { Counter } from '../../components/ui/Counter/Counter';
import { TypeManagerModal } from '../../components/ui/TypeManagerModal/TypeManagerModal';
import styles from './page.module.css';

const EMPTY_ARRAY: any[] = [];

export default function AssortmentPage() {
  const flowers = useSyncExternalStore(subscribeToFlowers, () => flowerService.getFlowers(), () => EMPTY_ARRAY);
  const types = useSyncExternalStore(subscribeToTypes, () => typeService.getTypes(), () => EMPTY_ARRAY);
  const { showToast } = useToast();

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isTypeManagerOpen, setIsTypeManagerOpen] = useState(false);
  const [isBouquetModalOpen, setIsBouquetModalOpen] = useState(false);

  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '', price: '', purchasePrice: '', description: '', image: '', typeId: '',
  });

  const [bouquetName, setBouquetName] = useState('');
  const [bouquetPrice, setBouquetPrice] = useState('');
  const [bouquetDescription, setBouquetDescription] = useState('');
  const [bouquetImage, setBouquetImage] = useState('');
  const [bouquetItems, setBouquetItems] = useState<{ flower: FlowerType; quantity: number }[]>([]);

  const headerActionsRef = useRef<HTMLDivElement>(null);

  // Ловушка фокуса для главных кнопок
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (isProductModalOpen || isTypeManagerOpen || isBouquetModalOpen) return;

      if (e.key === 'Tab' && headerActionsRef.current) {
        if (!headerActionsRef.current.contains(document.activeElement)) {
          e.preventDefault();
          const firstBtn = headerActionsRef.current.querySelector('button');
          if (firstBtn) (firstBtn as HTMLElement).focus();
        }
      }
    };

    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, [isProductModalOpen, isTypeManagerOpen, isBouquetModalOpen]);

  const handleCloseProductModal = useCallback(() => {
    setIsProductModalOpen(false);
    setEditingProductId(null);
  }, []);

  const handleCloseTypeManager = useCallback(() => setIsTypeManagerOpen(false), []);
  const handleCloseBouquetModal = useCallback(() => setIsBouquetModalOpen(false), []);

  // --- Логика для ТИПОВ ---
  const handleAddType = (name: string) => {
    typeService.addType(name);
    window.dispatchEvent(new Event('types-updated'));
    showToast('Тип продукта создан', 'success');
  };

  const handleUpdateType = (id: string, name: string) => {
    typeService.updateType(id, name);
    window.dispatchEvent(new Event('types-updated'));
    showToast('Тип продукта обновлен', 'success');
  };

  const handleDeleteType = (id: string) => {
    if (confirm('Удалить тип? Все товары этого типа станут "Без типа".')) {
      typeService.deleteType(id);
      flowerService.clearTypeFromFlowers(id);
      window.dispatchEvent(new Event('types-updated'));
      window.dispatchEvent(new Event('flowers-updated'));
      showToast('Тип удален', 'info');
    }
  };

  // --- Логика для ТОВАРОВ ---
  const handleOpenCreateProduct = () => {
    setEditingProductId(null);
    setFormData({ name: '', price: '', purchasePrice: '', description: '', image: '', typeId: '' });
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (flower: FlowerType) => {
    setEditingProductId(flower.id);
    setFormData({
      name: flower.name,
      price: flower.price.toString(),
      purchasePrice: flower.purchasePrice ? flower.purchasePrice.toString() : '',
      description: flower.description,
      image: flower.image,
      typeId: flower.typeId || '',
    });
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();

    // Валидация
    if (!formData.typeId) {
      showToast('Выберите тип продукта', 'error');
      return;
    }
    if (!formData.name.trim()) {
      showToast('Введите наименование', 'error');
      return;
    }
    if (!formData.price || Number(formData.price) <= 0) {
      showToast('Укажите корректную цену продажи', 'error');
      return;
    }

    try {
      const purchasePrice = formData.purchasePrice ? Number(formData.purchasePrice) : 0;
      const price = Number(formData.price);
      const image = formData.image || 'https://via.placeholder.com/150';

      if (editingProductId) {
        // Редактирование
        flowerService.updateFlower(editingProductId, {
          name: formData.name.trim(),
          price,
          purchasePrice,
          image,
          description: formData.description,
          typeId: formData.typeId,
        });
        showToast('Товар успешно обновлен', 'success');
      } else {
        // Создание
        flowerService.addFlower({
          name: formData.name.trim(),
          price,
          purchasePrice,
          image,
          description: formData.description,
          typeId: formData.typeId,
        });
        showToast('Товар успешно добавлен', 'success');
      }

      window.dispatchEvent(new Event('flowers-updated'));
      handleCloseProductModal();
      setFormData({ name: '', price: '', purchasePrice: '', description: '', image: '', typeId: '' });
    } catch (error) {
      console.error('Ошибка сохранения товара:', error);
      showToast('Ошибка при сохранении товара', 'error');
    }
  };

  const handleDeleteProduct = (id: string) => {
    if (confirm('Удалить этот товар?')) {
      flowerService.deleteFlower(id);
      window.dispatchEvent(new Event('flowers-updated'));
      showToast('Товар удален', 'info');
    }
  };

  // --- Логика для БУКЕТОВ ---
  const handleAddFlowerToBouquet = (flower: FlowerType) => {
    if (bouquetItems.find(i => i.flower.id === flower.id)) return;
    setBouquetItems([...bouquetItems, { flower, quantity: 1 }]);
  };

  const handleBouquetQuantityChange = (id: string, quantity: number) => {
    setBouquetItems(bouquetItems.map(i => i.flower.id === id ? { ...i, quantity } : i));
  };

  const handleRemoveFromBouquet = (id: string) => {
    setBouquetItems(bouquetItems.filter(i => i.flower.id !== id));
  };

  const handleSaveBouquet = (e: React.FormEvent) => {
    e.preventDefault();
    if (bouquetItems.length === 0) {
      showToast('Букет не может быть пустым. Добавьте хотя бы один цветок.', 'error');
      return;
    }

    const defaultImage = 'https://via.placeholder.com/300?text=Нет+фото';
    const finalImage = bouquetImage || defaultImage;

    bouquetService.addBouquet({
      name: bouquetName,
      price: Number(bouquetPrice),
      description: bouquetDescription,
      image: finalImage,
      composition: bouquetItems.map(i => ({ flowerId: i.flower.id, quantity: i.quantity })),
    });

    flowerService.addFlower({
      name: bouquetName,
      price: Number(bouquetPrice),
      purchasePrice: 0,
      image: finalImage,
      description: bouquetDescription || 'Готовый букет',
      typeId: 't-bouquet',
    });

    window.dispatchEvent(new Event('bouquets-updated'));
    window.dispatchEvent(new Event('flowers-updated'));

    setBouquetName('');
    setBouquetPrice('');
    setBouquetDescription('');
    setBouquetImage('');
    setBouquetItems([]);
    handleCloseBouquetModal();
    showToast('Букет успешно создан!', 'success');
  };

  return (
      <div>
        <div className={styles['page-header']}>
          <h1 className={styles.title}><FlowerIcon size={24} /> Ассортимент</h1>

          <div style={{ display: 'flex', gap: '12px' }} ref={headerActionsRef}>

            <button
                className={styles['add-button']}
                onClick={() => setIsTypeManagerOpen(true)}
                style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}
            >
              <Tag size={18} /> Управление типами
            </button>

            <button
                className={styles['add-button']}
                onClick={() => setIsBouquetModalOpen(true)}
                style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}
            >
              <Flower2 size={18} /> Создать букет
            </button>

            <button className={styles['add-button']} onClick={handleOpenCreateProduct}>
              <Plus size={18} /> Добавить товар
            </button>
          </div>
        </div>

        <div className={styles['table-container']}>
          <table className={styles.table}>
            <thead>
            <tr>
              <th>Наименование</th>
              <th>Тип</th>
              <th>Закупка</th>
              <th>Продажа</th>
              <th style={{ width: '100px', textAlign: 'right' }}>Действия</th>
            </tr>
            </thead>
            <tbody>
            {flowers.map((flower) => {
              const typeName = types.find((t) => t.id === flower.typeId)?.name || 'Без типа';
              return (
                  <tr key={flower.id}>
                    <td>
                      <div className={styles['flower-cell']}>
                        <div style={{ position: 'relative', width: 40, height: 40 }}>
                          <Image src={flower.image} alt={flower.name} fill sizes="40px" style={{ objectFit: 'cover', borderRadius: '8px' }} unoptimized={flower.image.startsWith('data:')} />
                        </div>
                        <div>
                          <div className={styles['flower-name']}>{flower.name}</div>
                          <div className={styles['flower-desc']}>{flower.description}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                    <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '12px', backgroundColor: 'var(--bg-main)', color: 'var(--text-muted)' }}>
                      {typeName}
                    </span>
                    </td>
                    <td>{flower.purchasePrice || 0} ₽</td>
                    <td style={{ fontWeight: 600 }}>{flower.price} ₽</td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                          className={styles['action-btn']}
                          onClick={() => handleOpenEditProduct(flower)}
                          title="Редактировать"
                          tabIndex={-1}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                          className={styles['action-btn']}
                          onClick={() => handleDeleteProduct(flower.id)}
                          title="Удалить"
                          tabIndex={-1}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
              );
            })}
            {flowers.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                    В ассортименте пока нет товаров
                  </td>
                </tr>
            )}
            </tbody>
          </table>
        </div>

        <TypeManagerModal
            isOpen={isTypeManagerOpen}
            onClose={handleCloseTypeManager}
            types={types}
            onAdd={handleAddType}
            onUpdate={handleUpdateType}
            onDelete={handleDeleteType}
        />

        {/* Модалка товара */}
        <Modal
            isOpen={isProductModalOpen}
            onClose={handleCloseProductModal}
            title={editingProductId ? "Редактировать товар" : "Новый товар"}
        >
          <form onSubmit={handleSaveProduct} className={styles['form-grid']}>
            <Input label="Наименование" id="name" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />

            <Select
                label="Тип продукта" id="type"
                placeholder="Выберите тип"
                options={types.map(t => ({ value: t.id, label: t.name }))}
                value={formData.typeId}
                onChange={(e) => setFormData({ ...formData, typeId: e.target.value })}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <Input label="Цена закупки (₽)" id="purchasePrice" type="number" value={formData.purchasePrice} onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })} />
              <Input label="Цена продажи (₽)" id="price" type="number" required value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} />
            </div>

            <FileInput
                label="Фото товара"
                onChange={(base64) => setFormData({ ...formData, image: base64 })}
            />

            <Input label="Описание" id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />

            <div className={styles['form-actions']}>
              <button type="button" className={styles['btn-cancel']} onClick={handleCloseProductModal}>Отмена</button>
              <button type="submit" className={styles['btn-submit']}>
                {editingProductId ? 'Сохранить изменения' : 'Создать'}
              </button>
            </div>
          </form>
        </Modal>

        {/* Модалка букета */}
        <Modal isOpen={isBouquetModalOpen} onClose={handleCloseBouquetModal} title="Создание букета">
          <form onSubmit={handleSaveBouquet} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '70vh', overflowY: 'auto', paddingRight: '8px' }}>
            <Input label="Название букета" id="bouquetName" required value={bouquetName} onChange={(e) => setBouquetName(e.target.value)} />
            <Input label="Цена продажи (₽)" id="bouquetPrice" type="number" required value={bouquetPrice} onChange={(e) => setBouquetPrice(e.target.value)} />
            <Input label="Описание" id="bouquetDescription" value={bouquetDescription} onChange={(e) => setBouquetDescription(e.target.value)} />

            <FileInput
                label="Фото готового букета"
                onChange={(base64) => setBouquetImage(base64)}
            />

            <div>
              <label style={{ fontSize: '0.85rem', fontWeight: 500, marginBottom: '8px', display: 'block' }}>Состав букета</label>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                {bouquetItems.map((item) => (
                    <div key={item.flower.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px', backgroundColor: 'var(--bg-main)', borderRadius: 'var(--radius-md)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ position: 'relative', width: 32, height: 32 }}>
                          <Image src={item.flower.image} alt={item.flower.name} fill style={{ objectFit: 'cover', borderRadius: '4px' }} unoptimized />
                        </div>
                        <span style={{ fontSize: '0.9rem' }}>{item.flower.name}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Counter value={item.quantity} onChange={(val) => handleBouquetQuantityChange(item.flower.id, val)} />
                        <button
                            type="button"
                            onClick={() => handleRemoveFromBouquet(item.flower.id)}
                            style={{ color: 'var(--text-muted)' }}
                            tabIndex={-1}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                ))}
                {bouquetItems.length === 0 && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Добавьте цветы из списка ниже</div>
                )}
              </div>

              <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                {flowers.filter(f => f.typeId !== 't-bouquet').map((flower) => (
                    <div
                        key={flower.id}
                        onClick={() => handleAddFlowerToBouquet(flower)}
                        style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px', cursor: 'pointer', borderBottom: '1px solid var(--border-color)' }}
                    >
                      <div style={{ position: 'relative', width: 24, height: 24 }}>
                        <Image src={flower.image} alt={flower.name} fill style={{ objectFit: 'cover', borderRadius: '4px' }} unoptimized />
                      </div>
                      <span style={{ fontSize: '0.85rem' }}>{flower.name}</span>
                      <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-muted)' }}>{flower.price} ₽</span>
                    </div>
                ))}
              </div>
            </div>

            <div className={styles['form-actions']}>
              <button type="button" className={styles['btn-cancel']} onClick={handleCloseBouquetModal}>Отмена</button>
              <button type="submit" className={styles['btn-submit']}>Сохранить букет</button>
            </div>
          </form>
        </Modal>
      </div>
  );
}