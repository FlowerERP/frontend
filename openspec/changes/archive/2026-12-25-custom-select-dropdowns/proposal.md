# Proposal: Custom select dropdowns

## Why

В проекте используются нативные браузерные `<select>`. На Windows они выглядят устаревшими и выпадающий список плохо сочетается с остальным интерфейсом приложения. Нужны единые кастомные селекты, одинаково работающие на macOS и Windows.

## What Changes

- Компонент `Select` переписывается на кастомный выпадающий список с кнопкой-триггером и списком опций в портале.
- Поддерживаются клавиатурная навигация, закрытие по Escape и клику вне, прокрутка длинных списков, disabled-опции и disabled-состояние селекта.
- Нативный `<select>` в модалке оформления брака на `/sales` заменяется на общий `Select`.
- Все существующие места использования `Select` переводятся на новый API `onChange(value: string)`.

## Impact

- `components/ui/Select/Select.tsx`, `components/ui/Select/Select.module.css`
- `app/login` и `app/register` не затрагиваются
- `components/employees/ScheduleTab.tsx`
- `app/assortment/page.tsx`, `app/assortment/[id]/page.tsx`, `app/archive/page.tsx`, `app/sales/page.tsx`
- `openspec/specs/custom-selects/spec.md`
