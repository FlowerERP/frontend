'use client';

import { Check, Plus } from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  formatDayNumber,
  formatMonthShort,
  formatWeekdayShort,
} from '../../lib/utils/schedule';

interface WeekDatePickerProps {
  weekDates: string[];
  selectedShiftTimes: Map<string, string>;
  isDisabled: boolean;
  onToggleDate: (date: string) => void;
}

export const WeekDatePicker = ({
  weekDates,
  selectedShiftTimes,
  isDisabled,
  onToggleDate,
}: WeekDatePickerProps) => {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
      {weekDates.map((date) => {
        const shiftTime = selectedShiftTimes.get(date);
        const isSelected = Boolean(shiftTime);

        return (
          <button
            key={date}
            type="button"
            aria-pressed={isSelected}
            disabled={isDisabled}
            onClick={() => onToggleDate(date)}
            className={cn(
              'flex min-h-32 flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors outline-none',
              'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
              'disabled:cursor-not-allowed disabled:opacity-50',
              isSelected
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : 'bg-background hover:border-primary/60 hover:bg-accent',
            )}
          >
            <span className="text-xs font-medium tracking-wide uppercase opacity-75">
              {formatWeekdayShort(date)}
            </span>
            <span className="text-3xl leading-none font-semibold">
              {formatDayNumber(date)}
            </span>
            <span className="text-xs capitalize opacity-75">{formatMonthShort(date)}</span>
            <span className="mt-auto flex w-full items-center gap-1 text-xs font-medium">
              {isSelected ? (
                <>
                  <Check className="size-3.5 shrink-0" />
                  <span className="truncate">{shiftTime}</span>
                </>
              ) : (
                <>
                  <Plus className="size-3.5 shrink-0 opacity-60" />
                  <span className="truncate opacity-75">Рабочий день</span>
                </>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
