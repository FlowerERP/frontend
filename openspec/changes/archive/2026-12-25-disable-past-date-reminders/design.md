# Design: Disable adding reminders for past dates

## Approach

- В `ReminderCalendar` вычислять `isPast = dateKey < todayKey` (ISO-даты `YYYY-MM-DD` сравниваются лексикографически).
- Для прошедших дат кнопка «+» получает `disabled`, подсказку «Нельзя добавить заказ на прошедшую дату» и приглушённый стиль `.cell__add:disabled`.
- В `RemindersPage` дополнительно игнорировать `handleAddForDate` для дат меньше `todayKey`, чтобы защитить логику вне зависимости от UI.
