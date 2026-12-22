'use client';

import { Bookmark } from 'lucide-react';
import styles from './FavoriteButton.module.css';

interface FavoriteButtonProps {
  isFavorite: boolean;
  onToggle: () => void;
  className?: string;
  size?: 'sm' | 'md';
}

export const FavoriteButton = ({
  isFavorite,
  onToggle,
  className,
  size = 'md',
}: FavoriteButtonProps) => {
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onToggle();
  };

  const classes = [
    styles['favorite-button'],
    size === 'sm' ? styles['favorite-button--sm'] : '',
    isFavorite ? styles['favorite-button--active'] : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      onClick={handleClick}
      aria-label={isFavorite ? 'Убрать из избранного' : 'В избранное'}
      aria-pressed={isFavorite}
      title={isFavorite ? 'Убрать из избранного' : 'В избранное'}
    >
      <Bookmark size={size === 'sm' ? 16 : 18} fill={isFavorite ? 'currentColor' : 'none'} />
    </button>
  );
};
