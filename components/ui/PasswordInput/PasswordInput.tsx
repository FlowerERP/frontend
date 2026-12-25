'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input as InputPrimitive } from '../input';
import { Label } from '../label';
import { cn } from '@/lib/utils';
import styles from './PasswordInput.module.css';

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const PasswordInput = ({
  label,
  id,
  className = '',
  ...props
}: PasswordInputProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const toggleLabel = isVisible ? 'Скрыть пароль' : 'Показать пароль';

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      <div className={styles['password-input']}>
        <InputPrimitive
          id={id}
          {...props}
          type={isVisible ? 'text' : 'password'}
          className="pr-10"
        />
        <button
          type="button"
          className={styles['password-input__toggle']}
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-pressed={isVisible}
          onClick={() => setIsVisible((previous) => !previous)}
        >
          {isVisible ? <EyeOff /> : <Eye />}
        </button>
      </div>
    </div>
  );
};
