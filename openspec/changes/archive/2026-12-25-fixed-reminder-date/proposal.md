# Proposal: Fixed reminder date in modal

## Why

Заказ создаётся по нажатию «+» у конкретной даты в календаре, поэтому редактируемое поле даты в модалке лишнее и сбивает с толку. При редактировании дата события тоже уже задана в календаре.

## What Changes

- В модалке отложенного заказа дата больше не редактируется: она берётся из выбранной даты календаря (или из редактируемого напоминания) и отображается как фиксированное значение.
- Время напоминания, смещение и состав заказа остаются редактируемыми.

## Impact

- `components/reminders/ReminderFormModal/ReminderFormModal.tsx`
- `components/reminders/ReminderFormModal/ReminderFormModal.module.css`
- `openspec/specs/reminders-and-notifications/spec.md`
