# Design: Fixed reminder date in modal

## Approach

- В `ReminderFormModal` убрать состояние `date` и поле ввода даты; вычислять `const date = reminder?.date ?? initialDate`.
- Вместо поля ввода показать фиксированную дату в блоке с подписью «Дата заказа» в той же строке, что и время напоминания.
- `ReminderFormValues.date` и сохранение остаются без изменений: используется зафиксированная дата.
