'use client';

import { User, WorkShift } from '../../lib/types';
import { formatDayLabel, getEmployeeName } from '../../lib/utils/schedule';

interface WeekScheduleBoardProps {
  weekDates: string[];
  shiftsByDate: Map<string, WorkShift[]>;
  usersMap: Map<string, User>;
}

export const WeekScheduleBoard = ({
  weekDates,
  shiftsByDate,
  usersMap,
}: WeekScheduleBoardProps) => {
  return (
    <div className="overflow-x-auto pb-2">
      <div className="grid min-w-[840px] grid-cols-7 gap-2">
        {weekDates.map((day) => {
          const dayShifts = shiftsByDate.get(day) ?? [];

          return (
            <div key={day} className="flex min-h-40 flex-col rounded-lg border bg-card">
              <div className="border-b px-3 py-2 text-sm font-medium capitalize">
                {formatDayLabel(day)}
              </div>
              {dayShifts.length === 0 ? (
                <div className="px-3 py-3 text-xs text-muted-foreground">Нет смен</div>
              ) : (
                <ul className="flex flex-col divide-y">
                  {dayShifts.map((shift) => (
                    <li key={shift.id} className="flex flex-col gap-0.5 px-3 py-2">
                      <span className="truncate text-xs font-medium">
                        {getEmployeeName(usersMap, shift.employeeId)}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {shift.startTime} — {shift.endTime}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
