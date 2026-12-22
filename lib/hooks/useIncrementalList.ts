'use client';

import { useCallback, useMemo, useRef, useState } from 'react';

interface IncrementalListOptions {
  pageSize?: number;
  resetKey?: string;
}

export const useIncrementalList = <T,>(
  items: T[],
  { pageSize = 24, resetKey = '' }: IncrementalListOptions = {},
) => {
  const [state, setState] = useState({ key: resetKey, count: pageSize });

  if (state.key !== resetKey) {
    setState({ key: resetKey, count: pageSize });
  }

  const visibleCount = state.key === resetKey ? state.count : pageSize;
  const hasMore = items.length > visibleCount;
  const visibleItems = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount],
  );

  const loadMore = useCallback(() => {
    setState((previous) => {
      const current = previous.key === resetKey ? previous.count : pageSize;

      return {
        key: resetKey,
        count: Math.min(items.length, current + pageSize),
      };
    });
  }, [items.length, pageSize, resetKey]);

  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useCallback(
    (node: HTMLElement | null) => {
      observerRef.current?.disconnect();

      if (!node || !hasMore || typeof IntersectionObserver === 'undefined') return;

      observerRef.current = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            loadMore();
          }
        },
        { rootMargin: '240px' },
      );
      observerRef.current.observe(node);
    },
    [hasMore, loadMore],
  );

  return {
    visibleItems,
    hasMore,
    loadMore,
    sentinelRef,
    total: items.length,
    visibleCount,
  };
};
