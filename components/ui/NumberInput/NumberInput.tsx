'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

interface NumberInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: number | string;
  onChange: (val: number) => void;
}

export const NumberInput = ({ value, onChange, className = '', ...props }: NumberInputProps) => {
  // null означает, что показываем внешнее значение; строка — черновик ввода пользователя
  const [draft, setDraft] = useState<string | null>(null);
  const displayValue = draft ?? value.toString();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/[^0-9]/g, '');
    setDraft(rawValue);

    if (rawValue !== '') {
      onChange(parseInt(rawValue, 10));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    if (draft === '') {
      onChange(0);
      setDraft(null);
    } else if (draft !== null) {
      onChange(parseInt(draft, 10));
      setDraft(null);
    }

    props.onBlur?.(e);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
    props.onFocus?.(e);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const form = e.currentTarget.closest('form');
      if (form) {
        const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement;
        if (submitBtn) {
          submitBtn.click();
        } else {
          form.requestSubmit();
        }
      }
    }

    props.onKeyDown?.(e);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
      className={cn(
        'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30',
        className,
      )}
      {...props}
    />
  );
};
