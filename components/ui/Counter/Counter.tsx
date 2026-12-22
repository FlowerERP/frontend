'use client';

import { Minus, Plus } from 'lucide-react';
import { NumberInput } from '../NumberInput/NumberInput';
import { Button } from '../button';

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
    if (val > max) onChange(max);
    else onChange(val);
  };

  const displayValue = value === 0 ? '' : value;

  return (
    <div className="flex h-8 items-center overflow-hidden rounded-md border border-input bg-transparent focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        tabIndex={-1}
        className="size-8 rounded-none"
        onClick={handleDecrease}
      >
        <Minus />
      </Button>

      <NumberInput
        value={displayValue}
        onChange={handleInputChange}
        data-role="quantity"
        className="h-8 w-10 border-0 bg-transparent px-0 text-center text-sm font-semibold shadow-none focus-visible:ring-0"
      />

      <Button
        type="button"
        variant="ghost"
        size="icon"
        tabIndex={-1}
        className="size-8 rounded-none"
        onClick={handleIncrease}
      >
        <Plus />
      </Button>
    </div>
  );
};
