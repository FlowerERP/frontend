'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';
import styles from './SearchInput.module.css';

export interface SearchSuggestion {
  id: string;
  label: string;
  hint?: string;
}

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  suggestions?: SearchSuggestion[];
  onSuggestionSelect?: (suggestion: SearchSuggestion) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  autoFocus?: boolean;
  tabIndex?: number;
}

interface DropdownPosition {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

const DROPDOWN_GAP = 6;
const DROPDOWN_MAX_HEIGHT = 280;

export const SearchInput = ({
  value,
  onChange,
  suggestions = [],
  onSuggestionSelect,
  placeholder,
  ariaLabel,
  className = '',
  inputRef,
  autoFocus,
  tabIndex,
}: SearchInputProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition | null>(null);

  const hasSuggestions = suggestions.length > 0;
  const safeActiveIndex = activeIndex < suggestions.length ? activeIndex : -1;

  const updateDropdownPosition = useCallback(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const spaceBelow = window.innerHeight - rect.bottom - DROPDOWN_GAP;
    const spaceAbove = rect.top - DROPDOWN_GAP;
    const openBelow = spaceBelow >= Math.min(DROPDOWN_MAX_HEIGHT, 180) || spaceBelow >= spaceAbove;
    const availableHeight = Math.max(80, openBelow ? spaceBelow : spaceAbove);

    setDropdownPosition({
      left: rect.left,
      width: rect.width,
      ...(openBelow
        ? { top: rect.bottom + DROPDOWN_GAP }
        : { bottom: window.innerHeight - rect.top + DROPDOWN_GAP }),
      maxHeight: Math.min(DROPDOWN_MAX_HEIGHT, availableHeight),
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      const isInsideInput = containerRef.current?.contains(target);
      const isInsideDropdown = dropdownRef.current?.contains(target);

      if (!isInsideInput && !isInsideDropdown) {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);

    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  const showDropdown = isOpen && value.trim().length > 0 && hasSuggestions;

  useEffect(() => {
    if (!showDropdown) return;

    const handleViewportChange = (event?: Event) => {
      const target = event?.target as Node | null;
      if (target && dropdownRef.current?.contains(target)) return;

      updateDropdownPosition();
    };

    updateDropdownPosition();
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [showDropdown, updateDropdownPosition]);

  const selectSuggestion = (suggestion: SearchSuggestion) => {
    onChange(suggestion.label);
    onSuggestionSelect?.(suggestion);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleChange = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(nextValue.trim().length > 0);
    setActiveIndex(-1);
  };

  const handleClear = () => {
    handleChange('');
    inputRef?.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!hasSuggestions) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((previous) => (previous + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((previous) => (previous <= 0 ? suggestions.length - 1 : previous - 1));
    } else if (event.key === 'Enter') {
      if (isOpen && safeActiveIndex >= 0) {
        event.preventDefault();
        selectSuggestion(suggestions[safeActiveIndex]);
      }
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const dropdown = showDropdown && dropdownPosition && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={dropdownRef}
        id={listboxId}
        className={styles.dropdown}
        role="listbox"
        style={{
          left: dropdownPosition.left,
          width: dropdownPosition.width,
          top: dropdownPosition.top,
          bottom: dropdownPosition.bottom,
          maxHeight: dropdownPosition.maxHeight,
        }}
      >
        {suggestions.map((suggestion, index) => {
          const isActive = index === safeActiveIndex;

          return (
            <button
              key={suggestion.id}
              type="button"
              role="option"
              aria-selected={isActive}
              className={`${styles.option} ${isActive ? styles['option--active'] : ''}`}
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => selectSuggestion(suggestion)}
            >
              <span className={styles['option__label']}>{suggestion.label}</span>
              {suggestion.hint && (
                <span className={styles['option__hint']}>{suggestion.hint}</span>
              )}
            </button>
          );
        })}
      </div>,
      document.body,
    )
    : null;

  return (
    <div ref={containerRef} className={`${styles.root} ${className}`}>
      <Search size={18} color="var(--text-muted)" className={styles.icon} />
      <input
        ref={inputRef}
        type="text"
        className={styles.input}
        placeholder={placeholder}
        aria-label={ariaLabel}
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={listboxId}
        aria-autocomplete="list"
        autoComplete="off"
        autoFocus={autoFocus}
        tabIndex={tabIndex}
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        onFocus={() => {
          if (value.trim().length > 0 && hasSuggestions) {
            updateDropdownPosition();
            setIsOpen(true);
          }
        }}
        onKeyDown={handleKeyDown}
      />
      {value && (
        <button
          type="button"
          className={styles.clear}
          onClick={handleClear}
          aria-label="Очистить поиск"
          tabIndex={-1}
        >
          <X size={16} />
        </button>
      )}

      {dropdown}
    </div>
  );
};
