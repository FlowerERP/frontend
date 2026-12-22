'use client';

import styles from './ListFooter.module.css';

interface ListFooterProps {
  sentinelRef: (node: HTMLElement | null) => void;
  hasMore: boolean;
  onShowMore: () => void;
  visibleCount: number;
  total: number;
}

export const ListFooter = ({
  sentinelRef,
  hasMore,
  onShowMore,
  visibleCount,
  total,
}: ListFooterProps) => {
  if (!hasMore) return null;

  return (
    <div className={styles.footer}>
      <div ref={sentinelRef} className={styles.sentinel} aria-hidden="true" />
      <button type="button" className={styles.button} onClick={onShowMore}>
        Показать ещё ({visibleCount} из {total})
      </button>
    </div>
  );
};
