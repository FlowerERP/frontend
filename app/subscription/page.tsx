'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Flower2, LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  SUBSCRIPTION_PLANS,
  activateSubscription,
  canStartTrial,
  getSubscriptionOwnerId,
  getSubscriptionPlan,
  isSubscriptionActive,
} from '../../lib/services/subscription';
import { SubscriptionPlanId } from '../../lib/types';
import { formatMoney } from '../../lib/utils/format';
import { useToast } from '../../providers/ToastProvider';
import { useUser } from '../../providers/UserProvider';

const PLAN_FEATURES: Record<SubscriptionPlanId, string[]> = {
  trial: ['Полный доступ ко всем разделам', 'Срок действия — 3 месяца', 'Активируется один раз'],
  monthly: ['Полный доступ ко всем разделам', 'Срок действия — 1 месяц', 'Продление в любой момент'],
  yearly: ['Полный доступ ко всем разделам', 'Срок действия — 12 месяцев', 'Выгоднее помесячной оплаты'],
};

const formatDate = (isoDate: string): string => {
  return new Date(isoDate).toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

interface ShellProps {
  displayName: string;
  onLogout: () => void;
  children: React.ReactNode;
}

const SubscriptionShell = ({ displayName, onLogout, children }: ShellProps) => {
  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Flower2 className="size-5" />
          </span>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold">Flower Shop</span>
            <span className="text-xs text-muted-foreground">Управление цветочными магазинами</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:inline">{displayName}</span>
          <Button type="button" variant="outline" size="sm" onClick={onLogout}>
            <LogOut /> Выйти
          </Button>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pb-12">
        {children}
      </main>
    </div>
  );
};

export default function SubscriptionPage() {
  const router = useRouter();
  const { user, subscription, refreshAuth, logout, stores } = useUser();
  const { showToast } = useToast();
  const [pendingPlan, setPendingPlan] = useState<SubscriptionPlanId | null>(null);

  if (!user) return null;

  const ownerId = getSubscriptionOwnerId(user);
  const isActive = isSubscriptionActive(subscription);
  const currentPlan = subscription ? getSubscriptionPlan(subscription.planId) : undefined;
  const trialAvailable = canStartTrial(ownerId);
  const isOwner = user.role === 'owner';
  const displayName = `${user.firstName} ${user.lastName}`.trim();
  const appTarget = isOwner && stores.length === 0 ? '/stores' : '/';

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const handleActivate = async (planId: SubscriptionPlanId) => {
    setPendingPlan(planId);
    try {
      activateSubscription(ownerId, planId);
      await refreshAuth();
      showToast(
        planId === 'trial' ? 'Пробный период активирован' : 'Подписка активирована',
        'success',
      );
      router.replace(appTarget);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Не удалось активировать подписку',
        'error',
      );
    } finally {
      setPendingPlan(null);
    }
  };

  if (!isOwner) {
    return (
      <SubscriptionShell displayName={displayName} onLogout={handleLogout}>
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4 rounded-xl border bg-card p-6 shadow-sm">
          {isActive ? (
            <>
              <h1 className="text-2xl font-semibold">Подписка активна</h1>
              <p className="text-sm text-muted-foreground">
                Доступ к функционалу открыт. Подписку оплачивает владелец магазина.
              </p>
              {subscription && (
                <p className="text-sm text-muted-foreground">
                  Действует до {formatDate(subscription.expiresAt)}
                </p>
              )}
              <Button type="button" onClick={() => router.replace('/')}>
                Перейти в приложение
              </Button>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-semibold">Доступ ограничен</h1>
              <p className="text-sm text-muted-foreground">
                У владельца магазина нет активной подписки или пробного периода. Попросите
                владельца продлить подписку — после этого функционал станет доступен.
              </p>
              <Button type="button" variant="outline" onClick={handleLogout}>
                <LogOut /> Выйти из аккаунта
              </Button>
            </>
          )}
        </div>
      </SubscriptionShell>
    );
  }

  return (
    <SubscriptionShell displayName={displayName} onLogout={handleLogout}>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{isActive ? 'Подписка' : 'Тарифы подписки'}</h1>
        <p className="text-sm text-muted-foreground">
          {isActive
            ? 'Управляйте тарифом: продлите подписку или выберите другой план.'
            : 'Чтобы открыть доступ к управлению магазинами, активируйте бесплатный пробный период на 3 месяца или оформите подписку.'}
        </p>
      </div>

      {isActive && subscription && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/40 bg-primary/5 p-5">
          <div className="flex flex-col gap-1">
            <span className="flex items-center gap-2 font-medium">
              <ShieldCheck className="size-4 text-primary" /> Подписка активна
            </span>
            <span className="text-sm text-muted-foreground">
              Тариф «{currentPlan?.title ?? subscription.planId}»
              {subscription.isTrial ? ' (пробный период)' : ''} · действует до{' '}
              {formatDate(subscription.expiresAt)}
            </span>
          </div>
          <Button type="button" onClick={() => router.replace(appTarget)}>
            {isOwner && stores.length === 0 ? 'Создать магазин' : 'Перейти в приложение'}
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isTrialBlocked = plan.isTrial && !trialAvailable;
          const isCurrentPlan = isActive && subscription?.planId === plan.id;
          let actionLabel = isActive ? 'Продлить' : 'Оформить';

          if (plan.isTrial) {
            if (isCurrentPlan) {
              actionLabel = 'Пробный период активен';
            } else if (isActive) {
              actionLabel = 'Пробный период недоступен';
            } else if (subscription?.trialUsed) {
              actionLabel = 'Пробный период использован';
            } else {
              actionLabel = 'Начать пробный период';
            }
          }

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col gap-4 rounded-xl border bg-card p-5 ${
                plan.highlight ? 'border-primary shadow-sm' : ''
              }`}
            >
              {plan.highlight && (
                <span className="absolute -top-3 left-5 rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">
                  {plan.highlight}
                </span>
              )}

              <div className="flex flex-col gap-1">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  {plan.isTrial && <Sparkles className="size-4 text-primary" />}
                  {plan.title}
                </h2>
                <p className="text-xs text-muted-foreground">{plan.periodLabel}</p>
              </div>

              <span className="text-3xl font-bold">{formatMoney(plan.price)}</span>
              <p className="text-sm text-muted-foreground">{plan.description}</p>

              <ul className="flex flex-col gap-2 text-sm">
                {PLAN_FEATURES[plan.id].map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                type="button"
                className="mt-auto"
                variant={plan.isTrial ? 'outline' : 'default'}
                disabled={isTrialBlocked || pendingPlan !== null}
                onClick={() => handleActivate(plan.id)}
              >
                {pendingPlan === plan.id ? 'Активируем...' : actionLabel}
              </Button>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-muted-foreground">
        Оплата и активация подписки в прототипе выполняются локально в браузере.
      </p>
    </SubscriptionShell>
  );
}
