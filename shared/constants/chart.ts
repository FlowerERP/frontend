/**
 * Классы для встраивания карточки shadcn-chart в существующие карточки страниц:
 * убирают внешнюю обёртку пакета и растягивают график на контейнер.
 */
export const EMBEDDED_CHART_CLASS = [
  'h-full',
  'gap-0',
  'rounded-none',
  'border-0',
  'bg-transparent',
  'py-0',
  'shadow-none',
  '[&_[data-slot=card-content]]:min-h-0',
  '[&_[data-slot=card-content]]:px-0',
  '[&_[data-slot=chart]]:aspect-auto',
  '[&_[data-slot=chart]]:h-full',
  '[&_.recharts-cartesian-axis-tick-value]:fill-muted-foreground!',
  '[&_.recharts-cartesian-axis-tick-value]:text-[10px]',
].join(' ');
