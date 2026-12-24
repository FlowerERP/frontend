'use client';

import { Wallet } from 'lucide-react';
import { NumberInput } from '../ui/NumberInput/NumberInput';
import { EMPLOYEE_SALES_BONUS_PERCENT } from '../../shared/constants/salary';
import { formatMoney } from '../../lib/utils/format';
import { calculateEmployeeSalary } from '../../lib/utils/salary';

interface EmployeeSalaryProps {
  employeeId: string;
  employeeName: string;
  baseSalary: number;
  workedDays: number;
  monthlySales: number;
  onBaseSalaryChange: (value: number) => void;
}

export const EmployeeSalary = ({
  employeeId,
  employeeName,
  baseSalary,
  workedDays,
  monthlySales,
  onBaseSalaryChange,
}: EmployeeSalaryProps) => {
  const salary = calculateEmployeeSalary(
    baseSalary,
    workedDays,
    monthlySales,
    EMPLOYEE_SALES_BONUS_PERCENT,
  );
  const inputId = `employee-salary-${employeeId}`;

  return (
    <div className="flex flex-col gap-3 rounded-md border bg-muted/30 p-3 sm:p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex w-40 flex-col gap-2">
          <label htmlFor={inputId} className="text-xs text-muted-foreground">
            Оклад за день, ₽
          </label>
          <NumberInput
            id={inputId}
            value={baseSalary}
            onChange={onBaseSalaryChange}
            className="bg-background"
            placeholder="0"
            aria-label={`Оклад за день ${employeeName}`}
          />
        </div>

        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Wallet className="size-3.5" /> Зарплата за текущий месяц
          </span>
          <strong className="text-lg font-semibold">{formatMoney(salary.total)}</strong>
        </div>
      </div>

      <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
        <span>
          Оклад: {formatMoney(salary.dailyRate)} × {salary.workedDays} дн. ={' '}
          <strong className="font-medium text-foreground">
            {formatMoney(salary.basePay)}
          </strong>
        </span>
        <span>
          Бонус {EMPLOYEE_SALES_BONUS_PERCENT}% с продаж{' '}
          {formatMoney(salary.monthlySales)}:{' '}
          <strong className="font-medium text-foreground">
            {formatMoney(salary.bonus)}
          </strong>
        </span>
        <span>
          Итого к выплате:{' '}
          <strong className="font-medium text-foreground">
            {formatMoney(salary.total)}
          </strong>
        </span>
      </div>
    </div>
  );
};
