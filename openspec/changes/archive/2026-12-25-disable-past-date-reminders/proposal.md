# Proposal: Disable adding reminders for past dates

## Why

Отложенный заказ имеет смысл планировать только на сегодня или будущие даты. Сейчас кнопка «+» доступна и на прошедших датах, что позволяет создать бессмысленное напоминание в прошлом.

## What Changes

- Кнопка «+» у прошедших дат в календаре напоминаний становится неактивной (disabled) и не открывает форму.
- Сегодняшняя и будущие даты по-прежнему позволяют добавить отложенный заказ.

## Impact

- `components/reminders/ReminderCalendar/ReminderCalendar.tsx`
- `components/reminders/ReminderCalendar/ReminderCalendar.module.css`
- `app/reminders/page.tsx`
- `openspec/specs/reminders-and-notifications/spec.md`
