'use client';

import { LayoutGrid, List as ListIcon } from 'lucide-react';
import { ProductViewMode } from '@/lib/hooks/usePersistentViewMode';
import styles from './ViewToggle.module.css';

interface ViewToggleProps {
  value: ProductViewMode;
  onChange: (mode: ProductViewMode) => void;
}

const VIEW_OPTIONS: { mode: ProductViewMode; label: string; icon: typeof LayoutGrid }[] = [
  { mode: 'cards', label: 'Карточки', icon: LayoutGrid },
  { mode: 'list', label: 'Список', icon: ListIcon },
];

export const ViewToggle = ({ value, onChange }: ViewToggleProps) => {
  return (
    <div className={styles.toggle} role="group" aria-label="Вид списка товаров">
      {VIEW_OPTIONS.map((option) => {
        const Icon = option.icon;
        const isActive = option.mode === value;

        return (
          <button
            key={option.mode}
            type="button"
            className={`${styles.button} ${isActive ? styles['button--active'] : ''}`}
            aria-pressed={isActive}
            aria-label={option.label}
            title={option.label}
            onClick={() => onChange(option.mode)}
          >
            <Icon size={16} />
            <span className={styles.label}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};
