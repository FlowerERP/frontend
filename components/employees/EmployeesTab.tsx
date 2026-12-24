'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Check, Copy, Link2, UserPlus, Users as UsersIcon } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/Input/Input';
import { NumberInput } from '../ui/NumberInput/NumberInput';
import { Modal } from '../ui/Modal/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog/ConfirmDialog';
import { getUsersSnapshot, subscribeToUsers } from '../../lib/services/auth';
import {
  getEmployeeMonthlySales,
  getEmployeeMonthlyWorkedDays,
  getEmployeesByOwner,
  setEmployeeBaseSalary,
  setEmployeeStores,
} from '../../lib/services/employees';
import { subscribeToHistory } from '../../lib/services/history';
import { subscribeToShifts } from '../../lib/services/shifts';
import {
  createInvite,
  getInvitesSnapshot,
  resolveInviteStatus,
  revokeInvite,
  subscribeToInvites,
} from '../../lib/services/invites';
import { InviteStatus, StoreInvite, User } from '../../lib/types';
import { formatDateTime, formatMoney } from '../../lib/utils/format';
import { EMPLOYEE_SALES_BONUS_PERCENT } from '../../shared/constants/salary';
import { useUser } from '../../providers/UserProvider';
import { useToast } from '../../providers/ToastProvider';
import { EmployeeSalary } from './EmployeeSalary';

const EMPTY_USERS: User[] = [];
const EMPTY_INVITES: StoreInvite[] = [];

const STATUS_LABELS: Record<InviteStatus, string> = {
  active: 'Активно',
  used: 'Использовано',
  revoked: 'Отозвано',
  expired: 'Истекло',
};

const STATUS_CLASSES: Record<InviteStatus, string> = {
  active: 'bg-emerald-500/10 text-emerald-600',
  used: 'bg-muted text-muted-foreground',
  revoked: 'bg-destructive/10 text-destructive',
  expired: 'bg-amber-500/10 text-amber-600',
};

const fallbackCopy = (text: string): boolean => {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand('copy');
  } catch (error) {
    console.error('Не удалось скопировать ссылку', error);
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
};

const copyText = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    console.error('Clipboard API недоступен, пробуем запасной способ', error);
  }

  return fallbackCopy(text);
};

interface CreatedInviteState {
  invite: StoreInvite;
  link: string;
}

export const EmployeesTab = () => {
  const { user, stores } = useUser();
  const { showToast } = useToast();
  const users = useSyncExternalStore(subscribeToUsers, () => getUsersSnapshot(), () => EMPTY_USERS);
  const invites = useSyncExternalStore(
    subscribeToInvites,
    () => getInvitesSnapshot(),
    () => EMPTY_INVITES,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [createdInvite, setCreatedInvite] = useState<CreatedInviteState | null>(null);
  const [inviteBaseSalary, setInviteBaseSalary] = useState(0);
  const [pendingRevokeInviteId, setPendingRevokeInviteId] = useState<string | null>(null);
  const [historyVersion, setHistoryVersion] = useState(0);
  const [shiftsVersion, setShiftsVersion] = useState(0);

  useEffect(() => {
    return subscribeToHistory(() => setHistoryVersion((version) => version + 1));
  }, []);

  useEffect(() => {
    return subscribeToShifts(() => setShiftsVersion((version) => version + 1));
  }, []);

  const ownerId = user?.id ?? '';
  const employees = useMemo(() => {
    void users;

    return ownerId ? getEmployeesByOwner(ownerId) : [];
  }, [ownerId, users]);
  const monthlySalesByEmployee = useMemo(() => {
    void historyVersion;

    return employees.reduce<Record<string, number>>((acc, employee) => {
      acc[employee.id] = getEmployeeMonthlySales(employee.id, stores);

      return acc;
    }, {});
  }, [employees, stores, historyVersion]);
  const workedDaysByEmployee = useMemo(() => {
    void shiftsVersion;

    return employees.reduce<Record<string, number>>((acc, employee) => {
      acc[employee.id] = getEmployeeMonthlyWorkedDays(employee.id);

      return acc;
    }, {});
  }, [employees, shiftsVersion]);
  const ownerInvites = useMemo(
    () =>
      invites
        .filter((invite) => invite.ownerId === ownerId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [invites, ownerId],
  );

  if (!user) return null;

  const buildInviteLink = (token: string): string => {
    return `${window.location.origin}/invite/${token}`;
  };

  const handleOpenInviteModal = () => {
    setCreatedInvite(null);
    setInviteBaseSalary(0);
    setIsModalOpen(true);
  };

  const handleCloseInviteModal = () => {
    setIsModalOpen(false);
    setCreatedInvite(null);
    setInviteBaseSalary(0);
  };

  const handleCreateInvite = () => {
    const invite = createInvite(user.id, inviteBaseSalary);
    const link = buildInviteLink(invite.token);
    setCreatedInvite({ invite, link });
  };

  const handleBaseSalaryChange = (employee: User, value: number) => {
    setEmployeeBaseSalary(employee.id, value);
  };

  const handleCopy = async (text: string) => {
    const isCopied = await copyText(text);
    if (isCopied) {
      showToast('Ссылка скопирована в буфер обмена', 'success');
    } else {
      showToast('Не удалось скопировать ссылку', 'error');
    }
  };

  const handleRevoke = (inviteId: string) => {
    setPendingRevokeInviteId(inviteId);
  };

  const confirmRevoke = () => {
    if (!pendingRevokeInviteId) return;

    revokeInvite(pendingRevokeInviteId);
    showToast('Приглашение отозвано', 'info');
    setPendingRevokeInviteId(null);
  };

  const handleToggleStore = (employee: User, storeId: string) => {
    const currentIds = employee.storeIds ?? [];
    const nextIds = currentIds.includes(storeId)
      ? currentIds.filter((id) => id !== storeId)
      : [...currentIds, storeId];
    setEmployeeStores(employee.id, nextIds, stores);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <UsersIcon className="size-5" /> Сотрудники
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Приглашайте сотрудников и назначайте их на магазины.
          </p>
        </div>
        <Button type="button" onClick={handleOpenInviteModal}>
          <UserPlus /> Добавить сотрудника
        </Button>
      </div>

      <div className="rounded-lg border bg-card p-4 sm:p-5">
        {employees.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Сотрудников пока нет. Нажмите «Добавить сотрудника», чтобы создать ссылку-приглашение.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {employees.map((employee) => {
              const assignedIds = employee.storeIds ?? [];
              const displayName = `${employee.firstName} ${employee.lastName}`.trim();
              const initial = employee.firstName.trim().charAt(0).toUpperCase() || '?';

              return (
                <li
                  key={employee.id}
                  className="flex flex-col gap-3 rounded-lg border p-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold">
                      {initial}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{displayName}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {employee.email || employee.phone || '—'}
                      </div>
                    </div>
                    <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      Флорист
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-xs text-muted-foreground">Магазины сотрудника:</span>
                    <div className="flex flex-wrap gap-2">
                      {stores.map((store) => {
                        const isChecked = assignedIds.includes(store.id);

                        return (
                          <label
                            key={store.id}
                            className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1 text-xs ${
                              isChecked ? 'border-primary bg-primary/5' : ''
                            }`}
                          >
                            <input
                              type="checkbox"
                              className="size-3.5 accent-primary"
                              checked={isChecked}
                              onChange={() => handleToggleStore(employee, store.id)}
                            />
                            {store.name}
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <EmployeeSalary
                    employeeId={employee.id}
                    employeeName={displayName}
                    baseSalary={employee.baseSalary ?? 0}
                    workedDays={workedDaysByEmployee[employee.id] ?? 0}
                    monthlySales={monthlySalesByEmployee[employee.id] ?? 0}
                    onBaseSalaryChange={(value) => handleBaseSalaryChange(employee, value)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Link2 className="size-5" /> Приглашения
        </h2>

        {ownerInvites.length === 0 ? (
          <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
            Приглашений пока нет.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {ownerInvites.map((invite) => {
              const status = resolveInviteStatus(invite);
              const link = buildInviteLink(invite.token);

              return (
                <li
                  key={invite.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASSES[status]}`}
                      >
                        {STATUS_LABELS[status]}
                      </span>
                      <span className="truncate font-mono text-xs text-muted-foreground">
                        …/{invite.token.slice(0, 8)}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Создано: {formatDateTime(invite.createdAt)} · Действует до:{' '}
                      {formatDateTime(invite.expiresAt)} · Оклад за день:{' '}
                      {formatMoney(invite.baseSalary ?? 0)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {status === 'active' && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopy(link)}
                        >
                          <Copy /> Копировать
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRevoke(invite.id)}
                        >
                          Отозвать
                        </Button>
                      </>
                    )}
                    {status === 'used' && invite.usedAt && (
                      <span className="text-xs text-muted-foreground">
                        Принято: {formatDateTime(invite.usedAt)}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseInviteModal}
        title={createdInvite ? 'Приглашение сотрудника' : 'Добавить сотрудника'}
      >
        {createdInvite ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Отправьте эту ссылку сотруднику. Она действует 7 дней и привяжет его аккаунт к
              вашему магазину.
            </p>

            <Input
              label="Ссылка-приглашение"
              id="created-invite-link"
              readOnly
              value={createdInvite.link}
              onFocus={(event) => event.target.select()}
            />

            <div className="flex flex-col gap-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-2">
                <Check className="size-4 text-emerald-600" />
                Действует до {formatDateTime(createdInvite.invite.expiresAt)}
              </span>
              <span>
                Оклад за день: {formatMoney(createdInvite.invite.baseSalary ?? 0)} · Бонус с
                продаж: {EMPLOYEE_SALES_BONUS_PERCENT}%
              </span>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleCloseInviteModal}>
                Готово
              </Button>
              <Button type="button" onClick={() => handleCopy(createdInvite.link)}>
                <Copy /> Скопировать ссылку
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              Укажите оклад сотрудника за один рабочий день. Дополнительно он получает{' '}
              {EMPLOYEE_SALES_BONUS_PERCENT}% с каждой продажи за текущий месяц.
            </p>

            <div className="flex flex-col gap-2">
              <label htmlFor="invite-base-salary" className="text-sm font-medium">
                Оклад за день, ₽
              </label>
              <NumberInput
                id="invite-base-salary"
                value={inviteBaseSalary}
                onChange={setInviteBaseSalary}
                placeholder="0"
                aria-label="Оклад за день"
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleCloseInviteModal}>
                Отмена
              </Button>
              <Button type="button" onClick={handleCreateInvite}>
                <UserPlus /> Создать ссылку
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={pendingRevokeInviteId !== null}
        title="Отозвать приглашение?"
        description="Ссылка-приглашение перестанет работать, и по ней нельзя будет зарегистрироваться."
        confirmLabel="Отозвать"
        onConfirm={confirmRevoke}
        onCancel={() => setPendingRevokeInviteId(null)}
      />
    </div>
  );
};
