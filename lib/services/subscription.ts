import { Subscription, SubscriptionPlanId } from '../types';
import { canUseStorage, readJson, storageKey, writeJson } from './storage';

const SUBSCRIPTION_KEY_PREFIX = storageKey('subscription:');
const TRIAL_DURATION_MONTHS = 3;
const MONTHLY_DURATION_MONTHS = 1;
const YEARLY_DURATION_MONTHS = 12;

export interface SubscriptionPlan {
  id: SubscriptionPlanId;
  title: string;
  price: number;
  periodLabel: string;
  durationMonths: number;
  description: string;
  isTrial: boolean;
  highlight?: string;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'trial',
    title: 'Пробный период',
    price: 0,
    periodLabel: '3 месяца бесплатно',
    durationMonths: TRIAL_DURATION_MONTHS,
    description: 'Полный доступ ко всем возможностям сервиса. Активируется один раз.',
    isTrial: true,
  },
  {
    id: 'monthly',
    title: 'Месяц',
    price: 990,
    periodLabel: 'в месяц',
    durationMonths: MONTHLY_DURATION_MONTHS,
    description: 'Все функции сервиса без долгосрочных обязательств.',
    isTrial: false,
  },
  {
    id: 'yearly',
    title: 'Год',
    price: 9900,
    periodLabel: 'в год · 825 ₽ в месяц',
    durationMonths: YEARLY_DURATION_MONTHS,
    description: 'Выгоднее помесячной оплаты на 17%.',
    isTrial: false,
    highlight: 'Выгодно',
  },
];

const getSubscriptionKey = (ownerId: string): string => `${SUBSCRIPTION_KEY_PREFIX}${ownerId}`;

export const getSubscriptionOwnerId = (user: { id: string; ownerId?: string }): string => {
  return user.ownerId ?? user.id;
};

export const getSubscriptionPlan = (planId: SubscriptionPlanId): SubscriptionPlan | undefined => {
  return SUBSCRIPTION_PLANS.find((plan) => plan.id === planId);
};

export const getSubscription = (ownerId: string): Subscription | null => {
  if (!ownerId || !canUseStorage()) return null;

  const stored = readJson<Subscription | null>(getSubscriptionKey(ownerId), null);
  if (!stored || typeof stored !== 'object') return null;

  return stored;
};

export const isSubscriptionActive = (subscription: Subscription | null): boolean => {
  if (!subscription) return false;

  const expiresAt = new Date(subscription.expiresAt).getTime();

  return Number.isFinite(expiresAt) && expiresAt > Date.now();
};

// Прибавление месяцев с сохранением дня месяца (31 января + 1 месяц = 28/29 февраля).
const addMonths = (date: Date, months: number): Date => {
  const next = new Date(date);
  const day = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, lastDay));

  return next;
};

export const canStartTrial = (ownerId: string): boolean => {
  const existing = getSubscription(ownerId);

  return !existing?.trialUsed && !isSubscriptionActive(existing);
};

export const activateSubscription = (
  ownerId: string,
  planId: SubscriptionPlanId,
): Subscription => {
  if (!canUseStorage()) {
    throw new Error('Хранилище недоступно');
  }

  const plan = getSubscriptionPlan(planId);
  if (!plan) {
    throw new Error('Тариф не найден');
  }

  const existing = getSubscription(ownerId);
  const isActive = isSubscriptionActive(existing);

  if (plan.isTrial && (existing?.trialUsed || isActive)) {
    throw new Error(
      existing?.trialUsed ? 'Пробный период уже использован' : 'У подписки уже есть активный срок',
    );
  }

  const now = new Date();
  const baseDate = isActive && existing ? new Date(existing.expiresAt) : now;
  const subscription: Subscription = {
    planId: plan.id,
    isTrial: plan.isTrial,
    trialUsed: Boolean(existing?.trialUsed) || plan.isTrial,
    startedAt: isActive && existing ? existing.startedAt : now.toISOString(),
    expiresAt: addMonths(baseDate, plan.durationMonths).toISOString(),
  };

  writeJson(getSubscriptionKey(ownerId), subscription);
  window.dispatchEvent(new Event('subscription-updated'));

  return subscription;
};

export const subscribeToSubscription = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('subscription-updated', callback);

  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('subscription-updated', callback);
  };
};
