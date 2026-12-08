'use client';

import { useState, useEffect } from 'react';

interface NumberInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
    value: number | string;
    onChange: (val: number) => void;
}

export const NumberInput = ({ value, onChange, className = '', ...props }: NumberInputProps) => {
    // Локальный стейт для отображения (чтобы можно было ввести пустоту)
    const [displayValue, setDisplayValue] = useState(value.toString());

    // Синхронизация с внешним value (если оно меняется извне)
    useEffect(() => {
        if (Number(displayValue) !== value) {
            setDisplayValue(value.toString());
        }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        // Оставляем только цифры
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        setDisplayValue(rawValue); // Показываем то, что ввели

        if (rawValue !== '') {
            onChange(parseInt(rawValue, 10));
        }
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        // Если оставили пустоту, принудительно ставим 0
        if (displayValue === '') {
            onChange(0);
            setDisplayValue('0');
        } else {
            onChange(parseInt(displayValue, 10));
        }
        props.onBlur?.(e);
    };

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
        // Автоматически выделяем текст при фокусе
        e.target.select();
        props.onFocus?.(e);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        // Если нажат Enter, ищем форму и вызываем submit
        if (e.key === 'Enter') {
            const form = e.currentTarget.closest('form');
            if (form) {
                const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement;
                if (submitBtn) {
                    submitBtn.click();
                } else {
                    form.requestSubmit(); // Запасной вариант
                }
            }
        }

        // Передаем событие дальше, если снаружи передали onKeyDown (для ловушек фокуса)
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
            className={className}
            {...props}
        />
    );
};