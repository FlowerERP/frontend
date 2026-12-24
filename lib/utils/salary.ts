export interface SalaryBreakdown {
  dailyRate: number;
  workedDays: number;
  basePay: number;
  monthlySales: number;
  bonus: number;
  total: number;
}

export interface MonthRange {
  start: Date;
  end: Date;
}

export const getCurrentMonthRange = (now = new Date()): MonthRange => {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  return { start, end };
};

export const normalizeBaseSalary = (value: number): number => {
  if (!Number.isFinite(value) || value < 0) return 0;

  return Math.round(value);
};

export const calculateEmployeeSalary = (
  dailyRate: number,
  workedDays: number,
  monthlySales: number,
  bonusPercent: number,
): SalaryBreakdown => {
  const normalizedRate = normalizeBaseSalary(dailyRate);
  const safeWorkedDays =
    Number.isFinite(workedDays) && workedDays > 0 ? Math.floor(workedDays) : 0;
  const basePay = normalizedRate * safeWorkedDays;
  const safeSales = Number.isFinite(monthlySales) && monthlySales > 0 ? monthlySales : 0;
  const bonus = Math.round((safeSales * bonusPercent) / 100);

  return {
    dailyRate: normalizedRate,
    workedDays: safeWorkedDays,
    basePay,
    monthlySales: safeSales,
    bonus,
    total: basePay + bonus,
  };
};
