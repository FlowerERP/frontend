'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { Label } from '../label';
import { cn } from '@/lib/utils';
import styles from './Select.module.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

interface SelectProps {
  label: string;
  id: string;
  options: SelectOption[];
  placeholder?: string;
  value?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  onChange?: (value: string) => void;
}

const MENU_GAP = 4;
const VIEWPORT_PADDING = 8;
const MIN_MENU_HEIGHT = 120;
const MAX_MENU_HEIGHT = 280;
const MIN_MENU_WIDTH = 160;

const findEnabledIndex = (
  options: SelectOption[],
  start: number,
  direction: 1 | -1,
): number => {
  const count = options.length;
  for (let offset = 0; offset < count; offset += 1) {
    const index = ((start + direction * offset) % count + count) % count;
    if (!options[index].disabled) return index;
  }

  return -1;
};

const findEdgeEnabledIndex = (
  options: SelectOption[],
  fromEnd: boolean,
): number => {
  const order = fromEnd
    ? Array.from({ length: options.length }, (_, index) => options.length - 1 - index)
    : Array.from({ length: options.length }, (_, index) => index);

  return order.find((index) => !options[index].disabled) ?? -1;
};

export const Select = ({
  label,
  id,
  options,
  placeholder = 'Выберите значение',
  value,
  disabled = false,
  required = false,
  className = '',
  onChange,
}: SelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listboxId = `${id}-listbox`;
  const labelId = `${id}-label`;

  const selectedOption = options.find((option) => option.value === value);
  const hasValue = Boolean(selectedOption);
  const displayLabel = selectedOption ? selectedOption.label : placeholder;
  const activeOptionId =
    isOpen && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PADDING;
    const spaceAbove = rect.top - VIEWPORT_PADDING;
    const shouldOpenUpward = spaceBelow < MIN_MENU_HEIGHT && spaceAbove > spaceBelow;
    const availableSpace = (shouldOpenUpward ? spaceAbove : spaceBelow) - MENU_GAP;
    const width = Math.min(
      Math.max(rect.width, MIN_MENU_WIDTH),
      window.innerWidth - VIEWPORT_PADDING * 2,
    );
    const left = Math.max(
      VIEWPORT_PADDING,
      Math.min(rect.left, window.innerWidth - VIEWPORT_PADDING - width),
    );
    const maxHeight = Math.max(
      MIN_MENU_HEIGHT,
      Math.min(MAX_MENU_HEIGHT, availableSpace),
    );

    setPosition({
      left,
      width,
      maxHeight,
      ...(shouldOpenUpward
        ? { bottom: window.innerHeight - rect.top + MENU_GAP }
        : { top: rect.bottom + MENU_GAP }),
    });
  }, []);

  const openMenu = (fromEnd: boolean) => {
    if (disabled) return;

    const selectedIndex = options.findIndex(
      (option) => option.value === value && !option.disabled,
    );
    const initialIndex = selectedIndex >= 0
      ? selectedIndex
      : findEdgeEnabledIndex(options, fromEnd);

    setActiveIndex(initialIndex);
    setIsOpen(true);
  };

  const closeMenu = useCallback((restoreFocus = false) => {
    setIsOpen(false);
    setActiveIndex(-1);

    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const selectOption = (option: SelectOption) => {
    if (option.disabled) return;

    onChange?.(option.value);
    closeMenu(true);
  };

  const moveActive = (direction: 1 | -1) => {
    if (options.length === 0) return;

    const start = activeIndex < 0
      ? (direction === 1 ? -1 : 0)
      : activeIndex;
    const nextIndex = findEnabledIndex(options, start + direction, direction);
    if (nextIndex >= 0) setActiveIndex(nextIndex);
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    const { key } = event;

    if (!isOpen) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        event.preventDefault();
        openMenu(key === 'ArrowUp');
      }
      return;
    }

    if (key === 'ArrowDown') {
      event.preventDefault();
      moveActive(1);
      return;
    }

    if (key === 'ArrowUp') {
      event.preventDefault();
      moveActive(-1);
      return;
    }

    if (key === 'Home') {
      event.preventDefault();
      const firstIndex = findEdgeEnabledIndex(options, false);
      if (firstIndex >= 0) setActiveIndex(firstIndex);
      return;
    }

    if (key === 'End') {
      event.preventDefault();
      const lastIndex = findEdgeEnabledIndex(options, true);
      if (lastIndex >= 0) setActiveIndex(lastIndex);
      return;
    }

    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (activeIndex >= 0 && options[activeIndex]) {
        selectOption(options[activeIndex]);
      }
      return;
    }

    if (key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
      return;
    }

    if (key === 'Tab') {
      closeMenu();
    }
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleViewportChange = () => updatePosition();
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }

      closeMenu();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, closeMenu]);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      closeMenu(true);
    };

    window.addEventListener('keydown', handleEscape, true);
    return () => window.removeEventListener('keydown', handleEscape, true);
  }, [isOpen, closeMenu]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;

    const activeElement = document.getElementById(
      `${listboxId}-option-${activeIndex}`,
    );
    activeElement?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, activeIndex, listboxId]);

  return (
    <div className={cn(styles.select, className)}>
      <Label id={labelId} htmlFor={id}>{label}</Label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        className={styles.select__trigger}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        aria-activedescendant={activeOptionId}
        aria-labelledby={labelId}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => (isOpen ? closeMenu() : openMenu(false))}
        onKeyDown={handleTriggerKeyDown}
      >
        <span
          className={cn(
            styles.select__value,
            !hasValue && styles['select__value--placeholder'],
          )}
        >
          {displayLabel}
        </span>
        <ChevronDown
          className={cn(
            styles.select__chevron,
            isOpen && styles['select__chevron--open'],
          )}
          aria-hidden="true"
        />
      </button>

      {isOpen && position && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={menuRef}
              className={styles.select__menu}
              style={{
                position: 'fixed',
                top: position.top,
                bottom: position.bottom,
                left: position.left,
                width: position.width,
                maxHeight: position.maxHeight,
              }}
            >
              {options.length === 0 ? (
                <div className={styles.select__empty}>Нет вариантов</div>
              ) : (
                <ul
                  id={listboxId}
                  role="listbox"
                  aria-labelledby={labelId}
                  className={styles.select__list}
                >
                  {options.map((option, index) => {
                    const isSelected = option.value === value;
                    const isActive = index === activeIndex;

                    return (
                      <li
                        key={option.value}
                        id={`${listboxId}-option-${index}`}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled || undefined}
                        className={cn(
                          styles.select__option,
                          isActive && styles['select__option--active'],
                          option.disabled && styles['select__option--disabled'],
                        )}
                        onClick={() => selectOption(option)}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => {
                          if (!option.disabled) setActiveIndex(index);
                        }}
                      >
                        <span className={styles.select__optionLabel}>
                          {option.label}
                        </span>
                        {isSelected && (
                          <Check className={styles.select__check} aria-hidden="true" />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
};
