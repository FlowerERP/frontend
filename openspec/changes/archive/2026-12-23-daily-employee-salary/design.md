# Design: daily-employee-salary

- `baseSalary` у пользователя и приглашения трактуется как дневная ставка в рублях и нормализуется до неотрицательного целого.
- В `lib/services/employees.ts` добавляется `getEmployeeMonthlyWorkedDays(employeeId, now)`: считает уникальные даты смен сотрудника в текущем календарном месяце по всем магазинам из `shifts`.
- `calculateEmployeeSalary(dailyRate, workedDays, monthlySales, bonusPercent)` возвращает `dailyRate`, `workedDays`, `basePay` (ставка × дни), `monthlySales`, `bonus` и `total`.
- `EmployeesTab` подписывается на изменения расписания (`subscribeToShifts`) наряду с историей продаж и пользователями, чтобы пересчитывать количество рабочих дней реактивно.
- Формулировки в окне приглашения, списке приглашений и карточке сотрудника меняются на «Оклад за день, ₽».
