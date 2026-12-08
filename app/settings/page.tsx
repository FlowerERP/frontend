'use client';

import { useState } from 'react';
import { Settings, Palette, Bell, Database, Leaf, Sun, Moon, Download, Trash2, Archive } from 'lucide-react';
import { useTheme } from '../../providers/ThemeProvider';
import { useToast } from '../../providers/ToastProvider';
import { inventoryService } from '../../lib/services/inventory'; // Импорт сервиса остатков
import { Switch } from '../../components/ui/Switch/Switch';
import styles from './page.module.css';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [notifyLowStock, setNotifyLowStock] = useState(true);
  const [notifySales, setNotifySales] = useState(false);
  const [autoPopularity, setAutoPopularity] = useState(true);

  // Сброс всего (Ассортимент, История, Склад и т.д.)
  const handleClearAllData = () => {
    if (confirm('ВНИМАНИЕ! Это удалит весь ассортимент, историю и настройки. Вы уверены?')) {
      localStorage.clear();
      showToast('Все данные успешно сброшены', 'info');
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  // Сброс только физического склада (Остатки в 0)
  const handleClearStock = () => {
    if (confirm('Обнулить остатки на складе? Ассортимент товаров и их цены останутся на месте.')) {
      inventoryService.clearAllStock();
      showToast('Склад успешно обнулен', 'success');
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
            Выберите цветовую тему интерфейса.
          </p>
          <div className={styles['theme-selector']}>
            <button
                className={`${styles['theme-btn']} ${theme === 'default' ? styles['theme-btn--active'] : ''}`}
                onClick={() => setTheme('default')}
            >
              <Leaf size={18} /> Зеленая (Основная)
            </button>
            <button
                className={`${styles['theme-btn']} ${theme === 'light' ? styles['theme-btn--active'] : ''}`}
                onClick={() => setTheme('light')}
            >
              <Sun size={18} /> Светлая
            </button>
            <button
                className={`${styles['theme-btn']} ${theme === 'dark' ? styles['theme-btn--active'] : ''}`}
                onClick={() => setTheme('dark')}
            >
              <Moon size={18} /> Темная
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
              <button
                  className={styles['btn-outline']}
                  onClick={() => showToast('Экспорт данных будет доступен после интеграции с бэкендом.', 'info')}
              >
                <Download size={16} /> Экспортировать в CSV
              </button>
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Обнуление остатков склада. Товары останутся в каталоге, но их количество станет 0. Это полезно для инвентаризации.
              </p>
              <button className={styles['btn-outline']} onClick={handleClearStock}>
                <Archive size={16} /> Обнулить склад
              </button>
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Полный сброс приложения. Удалит весь ассортимент, историю операций, букеты и настройки.
              </p>
              <button className={styles['btn-danger']} onClick={handleClearAllData}>
                <Trash2 size={16} /> Сбросить все данные
              </button>
            </div>
          </div>
        </div>
      </div>
  );
}