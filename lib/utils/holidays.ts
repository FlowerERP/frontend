import { OperationRecord } from '../types';
import { StatsMetrics, calculateMetrics } from './stats';

export type HolidayId = 'march8' | 'mothersDay' | 'teachersDay';

export interface HolidayYearSummary {
  year: number;
  metrics: StatsMetrics;
}

export interface MetricDynamics {
  diff: number;
  percent: number | null;
  previousYear: number;
}

export interface HolidayComparisonPoint {
  date: string;
  [key: string]: string | number;
}

export interface HolidayComparison {
  years: number[];
  data: HolidayComparisonPoint[];
}

export interface HolidayConfig {
  id: HolidayId;
  label: string;
  periodLabel: string;
  dayLabels: string[];
  getDayIndex: (date: Date) => number | null;
}

export const getHolidayYearKey = (year: number): string => `year${year}`;

const MONTH_INDEX = {
  march: 2,
  october: 9,
  november: 10,
} as const;

const TEACHER_DAY_FIRST_DAY = 4;
const TEACHER_DAY_LAST_DAY = 5;
const WOMENS_DAY_FIRST_DAY = 6;
const WOMENS_DAY_LAST_DAY = 8;

const isSameDay = (left: Date, right: Date): boolean => {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
};

// День матери в России отмечается в последнее воскресенье ноября.
export const getMothersDayDate = (year: number): Date => {
  const lastDayOfNovember = new Date(year, MONTH_INDEX.november + 1, 0);
  const dayOfMonth = lastDayOfNovember.getDate() - lastDayOfNovember.getDay();

  return new Date(year, MONTH_INDEX.november, dayOfMonth);
};

const getMothersDayDayIndex = (date: Date): number | null => {
  const holidayDate = getMothersDayDate(date.getFullYear());
  const dayBeforeHoliday = new Date(
    holidayDate.getFullYear(),
    holidayDate.getMonth(),
    holidayDate.getDate() - 1,
  );

  if (isSameDay(date, holidayDate)) return 1;
  if (isSameDay(date, dayBeforeHoliday)) return 0;

  return null;
};

const getWomensDayIndex = (date: Date): number | null => {
  if (date.getMonth() !== MONTH_INDEX.march) return null;

  const day = date.getDate();
  if (day < WOMENS_DAY_FIRST_DAY || day > WOMENS_DAY_LAST_DAY) return null;

  return day - WOMENS_DAY_FIRST_DAY;
};

const getTeachersDayIndex = (date: Date): number | null => {
  if (date.getMonth() !== MONTH_INDEX.october) return null;

  const day = date.getDate();
  if (day < TEACHER_DAY_FIRST_DAY || day > TEACHER_DAY_LAST_DAY) return null;

  return day - TEACHER_DAY_FIRST_DAY;
};

export const HOLIDAYS: HolidayConfig[] = [
  {
    id: 'march8',
    label: '8 Марта',
    periodLabel: '6, 7 и 8 марта',
    dayLabels: ['6 марта', '7 марта', '8 марта'],
    getDayIndex: getWomensDayIndex,
  },
  {
    id: 'mothersDay',
    label: 'День матери',
    periodLabel: 'День матери и день накануне',
    dayLabels: ['День накануне', 'День матери'],
    getDayIndex: getMothersDayDayIndex,
  },
  {
    id: 'teachersDay',
    label: 'День учителя',
    periodLabel: '4 и 5 октября',
    dayLabels: ['4 октября', '5 октября'],
    getDayIndex: getTeachersDayIndex,
  },
];

export const getHolidayConfig = (holidayId: HolidayId): HolidayConfig => {
  return HOLIDAYS.find((holiday) => holiday.id === holidayId) ?? HOLIDAYS[0];
};

export const buildHolidayYearSummaries = (
  history: OperationRecord[],
  holidayId: HolidayId,
): HolidayYearSummary[] => {
  const holiday = getHolidayConfig(holidayId);
  const recordsByYear = new Map<number, OperationRecord[]>();

  history.forEach((record) => {
    const date = new Date(record.date);
    if (holiday.getDayIndex(date) === null) return;

    const year = date.getFullYear();
    const existing = recordsByYear.get(year);

    if (existing) {
      existing.push(record);
    } else {
      recordsByYear.set(year, [record]);
    }
  });

  return Array.from(recordsByYear.entries())
    .sort(([leftYear], [rightYear]) => rightYear - leftYear)
    .map(([year, records]) => ({
      year,
      metrics: calculateMetrics(records),
    }));
};

export const getPreviousYearSummary = (
  summaries: HolidayYearSummary[],
  year: number,
): HolidayYearSummary | null => {
  return summaries.find((summary) => summary.year < year) ?? null;
};

export const calculateMetricDynamics = (
  current: number,
  previous: number,
  previousYear: number,
): MetricDynamics => {
  const diff = current - previous;
  const percent = previous === 0 ? null : Math.round((diff / previous) * 100);

  return { diff, percent, previousYear };
};

export const buildHolidayComparison = (
  history: OperationRecord[],
  holidayId: HolidayId,
  currentYear = new Date().getFullYear(),
): HolidayComparison => {
  const holiday = getHolidayConfig(holidayId);
  const salesByYear = new Map<number, number[]>();

  history.forEach((record) => {
    const date = new Date(record.date);
    const dayIndex = holiday.getDayIndex(date);
    if (dayIndex === null) return;

    const year = date.getFullYear();
    if (!salesByYear.has(year)) {
      salesByYear.set(year, holiday.dayLabels.map(() => 0));
    }

    if (record.type === 'sale') {
      const yearTotals = salesByYear.get(year) as number[];
      yearTotals[dayIndex] += record.amount;
    }
  });

  if (salesByYear.size === 0) {
    return { years: [], data: [] };
  }

  const yearsWithData = Array.from(salesByYear.keys());
  const earliestYear = Math.min(...yearsWithData);
  const latestYear = Math.max(currentYear, ...yearsWithData);
  const years: number[] = [];

  for (let year = latestYear; year >= earliestYear; year -= 1) {
    years.push(year);
  }

  const data = holiday.dayLabels.map((label, dayIndex) => {
    const point: HolidayComparisonPoint = { date: label };

    years.forEach((year) => {
      point[getHolidayYearKey(year)] = salesByYear.get(year)?.[dayIndex] ?? 0;
    });

    return point;
  });

  return { years, data };
};
