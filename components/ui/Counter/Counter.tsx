'use client';

import { Minus, Plus } from 'lucide-react';
import { NumberInput } from '../NumberInput/NumberInput';
import styles from './Counter.module.css';

interface CounterProps {
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
}

export const Counter = ({ value, onChange, min = 1, max = 999 }: CounterProps) => {
    const handleDecrease = () => onChange(Math.max(min, value - 1));
    const handleIncrease = () => onChange(Math.min(max, value + 1));

    const handleInputChange = (val: number) => {
        // Если ввели 0 (пустое поле), не блокируем ввод, но если превысили max — обрезаем
        if (val > max) onChange(max);
        else onChange(val);
    };

    // На случай если снаружи пришел 0, мы не ломаем отображение
    const displayValue = value === 0 ? '' : value;

    return (
        <div className={styles.counter}>
            <button
                type="button"
                tabIndex={-1}
                className={styles.counter__btn}
                onClick={handleDecrease}
            >
                <Minus size={14} />
            </button>

            <NumberInput
                value={displayValue}
                onChange={handleInputChange}
                data-role="quantity"
                className={styles.counter__input}
            />

            <button
                type="button"
                tabIndex={-1}
                className={styles.counter__btn}
                onClick={handleIncrease}
            >
                <Plus size={14} />
            </button>
        </div>
    );
};