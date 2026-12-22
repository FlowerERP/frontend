'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { Tabs } from '../../components/ui/Tabs/Tabs';
import { EmployeesTab } from '../../components/employees/EmployeesTab';
import { ScheduleTab } from '../../components/employees/ScheduleTab';

const TABS = [
  { id: 'employees', label: 'Сотрудники' },
  { id: 'schedule', label: 'Расписание' },
];

export default function EmployeesPage() {
  const [activeTab, setActiveTab] = useState('employees');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold sm:text-2xl">
          <Users className="size-6 shrink-0" /> Сотрудники
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Приглашения, назначение сотрудников на магазины и расписание смен с печатью.
        </p>
      </div>

      <Tabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === 'employees' ? <EmployeesTab /> : <ScheduleTab />}
    </div>
  );
}
