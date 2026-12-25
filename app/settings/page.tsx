'use client';

import { useState } from 'react';
import { Settings, Palette, Bell, Database, Sun, Moon, Droplets, Download, Trash2, Archive } from 'lucide-react';
import { useTheme } from '../../providers/ThemeProvider';
import { useToast } from '../../providers/ToastProvider';
import { inventoryService } from '../../lib/services/inventory'; // Импорт сервиса остатков
import { Switch } from '../../components/ui/Switch/Switch';
import { Button } from '../../components/ui/button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog/ConfirmDialog';
import styles from './page.module.css';

type PendingAction = 'clear-all-data' | 'clear-stock';

export default function SettingsPage() {
  const { scheme, style, setScheme, toggleStyle } = useTheme();
  const { showToast } = useToast();

  const [notifyLowStock, setNotifyLowStock] = useState(true);
  const [notifySales, setNotifySales] = useState(false);
  const [autoPopularity, setAutoPopularity] = useState(true);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const performClearAllData = () => {
    const keysToRemove: string[] = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key && key.startsWith('flower-shop:store:')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
    showToast('Данные магазинов успешно сброшены', 'info');
    setTimeout(() => window.location.reload(), 1000);
  };

  const performClearStock = () => {
    inventoryService.clearAllStock();
    showToast('Склад успешно обнулен', 'success');
  };

  const handleConfirmAction = () => {
    const action = pendingAction;
    setPendingAction(null);

    if (action === 'clear-all-data') {
      performClearAllData();
      return;
    }

    if (action === 'clear-stock') {
      performClearStock();
    }
  };

  return (
      <div className={styles.page}>
        <div className={styles.header}>
          <h1 className={styles.title}><Settings size={24} /> Настройки</h1>
        </div>

        {/* Секция: Внешний вид */}
        <div className={styles.section}>
          <h2 className={styles['section-title']}><Palette size={18} /> Внешний вид</h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
            Выберите цветовую схему и стиль интерфейса.
          </p>
          <div className={styles['theme-selector']}>
            <div className={styles['theme-selector__schemes']} role="group" aria-label="Цветовая схема">
              <button
                  className={`${styles['theme-btn']} ${scheme === 'light' ? styles['theme-btn--active'] : ''}`}
                  aria-pressed={scheme === 'light'}
                  onClick={() => setScheme('light')}
              >
                <Sun size={18} /> Светлая
              </button>
              <button
                  className={`${styles['theme-btn']} ${scheme === 'dark' ? styles['theme-btn--active'] : ''}`}
                  aria-pressed={scheme === 'dark'}
                  onClick={() => setScheme('dark')}
              >
                <Moon size={18} /> Тёмная
              </button>
            </div>
            <button
                className={`${styles['theme-btn']} ${styles['theme-btn--style']} ${style === 'liquid' ? styles['theme-btn--active'] : ''}`}
                aria-pressed={style === 'liquid'}
                onClick={toggleStyle}
            >
              <Droplets size={18} /> Ликвид
            </button>
          </div>
        </div>

        {/* Секция: Уведомления */}
        <div className={styles.section}>
          <h2 className={styles['section-title']}><Bell size={18} /> Уведомления</h2>
          <div>
            <Switch
                id="notify-low-stock"
                label="Низкий остаток на складе"
                description="Показывать предупреждение, если товара осталось меньше 10 штук."
                checked={notifyLowStock}
                onChange={setNotifyLowStock}
            />
            <Switch
                id="notify-sales"
                label="Отчеты о продажах"
                description="Присылать ежедневную сводку по выручке."
                checked={notifySales}
                onChange={setNotifySales}
            />
            <Switch
                id="auto-popularity"
                label="Автоматическая популярность"
                description="Увеличивать рейтинг товара при каждой продаже."
                checked={autoPopularity}
                onChange={setAutoPopularity}
            />
          </div>
        </div>

        {/* Секция: Управление данными */}
        <div className={styles.section}>
          <h2 className={styles['section-title']}><Database size={18} /> Управление данными</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Экспорт данных магазина для отчетности или резервного копирования.
              </p>
              <Button
                  variant="outline"
                  onClick={() => showToast('Экспорт данных будет доступен после интеграции с бэкендом.', 'info')}
              >
                <Download size={16} /> Экспортировать в CSV
              </Button>
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Обнуление остатков склада. Товары останутся в каталоге, но их количество станет 0. Это полезно для инвентаризации.
              </p>
              <Button variant="outline" onClick={() => setPendingAction('clear-stock')}>
                <Archive size={16} /> Обнулить склад
              </Button>
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Полный сброс приложения. Удалит весь ассортимент, историю операций, букеты и настройки.
              </p>
              <Button variant="destructive" onClick={() => setPendingAction('clear-all-data')}>
                <Trash2 size={16} /> Сбросить все данные
              </Button>
            </div>
          </div>
        </div>

        <ConfirmDialog
          isOpen={pendingAction !== null}
          title={
            pendingAction === 'clear-all-data'
              ? 'Сбросить все данные?'
              : 'Обнулить остатки на складе?'
          }
          description={
            pendingAction === 'clear-all-data'
              ? 'Будут удалены ассортимент, история операций, остатки и другие данные всех магазинов. Аккаунты сохранятся.'
              : 'Количество всех товаров на складе станет 0. Ассортимент товаров и их цены останутся на месте.'
          }
          confirmLabel={pendingAction === 'clear-all-data' ? 'Сбросить данные' : 'Обнулить склад'}
          onConfirm={handleConfirmAction}
          onCancel={() => setPendingAction(null)}
        />
      </div>
  );
}