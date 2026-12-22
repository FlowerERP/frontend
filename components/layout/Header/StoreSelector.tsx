'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronsUpDown, Search, Store as StoreIcon } from 'lucide-react';
import { useUser } from '../../../providers/UserProvider';
import { Button } from '../../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../ui/dropdown-menu';

export const StoreSelector = () => {
  const { stores, activeStore, activeStoreId, setActiveStore } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  const filteredStores = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return stores;

    return stores.filter((store) => {
      const haystack = `${store.name} ${store.address ?? ''}`.toLowerCase();

      return haystack.includes(normalizedQuery);
    });
  }, [stores, query]);

  if (stores.length === 0) return null;

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setQuery('');
    }
  };

  const handleSelect = (storeId: string) => {
    setActiveStore(storeId);
    handleOpenChange(false);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      handleOpenChange(false);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const firstMatch = filteredStores[0];
      if (firstMatch) {
        handleSelect(firstMatch.id);
      }
      return;
    }

    event.stopPropagation();
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          tabIndex={-1}
          aria-label="Выбрать магазин"
          className="h-8 min-w-0 max-w-40 justify-between gap-1.5 px-2 sm:max-w-56 sm:gap-2 sm:px-3"
        >
          <span className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
            <StoreIcon className="shrink-0 text-muted-foreground" />
            <span className="truncate text-sm font-medium">
              {activeStore?.name ?? 'Выберите магазин'}
            </span>
          </span>
          <ChevronsUpDown className="shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-2rem)] p-0">
        <div className="border-b p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleInputKeyDown}
              placeholder="Поиск по магазинам..."
              aria-label="Поиск по магазинам"
              className="flex h-8 w-full rounded-md border border-input bg-transparent pr-2 pl-8 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
            />
          </div>
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          {filteredStores.length === 0 ? (
            <p className="px-2 py-4 text-center text-xs text-muted-foreground">
              Ничего не найдено
            </p>
          ) : (
            filteredStores.map((store) => {
              const isActive = store.id === activeStoreId;

              return (
                <DropdownMenuItem
                  key={store.id}
                  tabIndex={-1}
                  className="cursor-pointer"
                  onSelect={(event) => {
                    event.preventDefault();
                    handleSelect(store.id);
                  }}
                >
                  <StoreIcon className="text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{store.name}</span>
                    {store.address && (
                      <span className="truncate text-xs text-muted-foreground">
                        {store.address}
                      </span>
                    )}
                  </span>
                  {isActive && <Check />}
                </DropdownMenuItem>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
