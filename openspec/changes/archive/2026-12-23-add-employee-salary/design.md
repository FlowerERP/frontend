# Design: add-employee-salary

- В `User` добавляется `baseSalary?: number`, в `StoreInvite` — `baseSalary?: number`. Оклад хранится в рублях, неотрицательное целое число.
- Процент с продаж фиксированный — `EMPLOYEE_SALES_BONUS_PERCENT = 5` в `shared/constants/salary.ts`.
- Чистый расчёт в `lib/utils/salary.ts`: `getCurrentMonthRange(now)` и `calculateEmployeeSalary(baseSalary, monthlySales, bonusPercent)`, где бонус и итог округляются до рубля.
- В `lib/services/employees.ts`:
  - `getEmployeeMonthlySales(employeeId, stores, now)` суммирует `amount` продаж сотрудника за текущий календарный месяц по истории всех магазинов владельца;
  - `setEmployeeBaseSalary(employeeId, baseSalary)` валидирует неотрицательное число и сохраняет через `updateUser`.
- `createInvite(ownerId, baseSalary)` сохраняет оклад в приглашении; `registerEmployee` переносит его в создаваемого сотрудника. Кнопка «Добавить сотрудника» открывает модалку с полем оклада и кнопкой «Создать ссылку», после чего показывает ссылку.
- В карточке сотрудника компонент `EmployeeSalary` показывает поле оклада и разбивку: оклад, продажи за месяц, бонус 5%, итог. Компонент `EmployeesTab` подписывается на изменения истории, чтобы суммы обновлялись реактивно.
