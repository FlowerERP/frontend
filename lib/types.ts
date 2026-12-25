import { LucideIcon } from 'lucide-react';

export type Role = 'owner' | 'florist';

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon; // Теперь здесь хранится компонент иконки
  href: string;
  roles: Role[];
}

export interface NavGroup {
  title?: string;
  items: NavItem[];
}

export interface ProductType {
  id: string;
  name: string;
  system?: boolean;
}

export interface Flower {
  id: string;
  name: string;
  price: number;          // Цена продажи
  purchasePrice: number;  // Цена закупки
  image: string;
  description: string;
  popularity: number;
  typeId: string;
  createdAt: string;
}

// Сущность для остатков (может быть расширена позже)
export interface StockItem {
  id: string;
  name: string;
  stock: number;
  unit: string;
}

export interface BouquetItem {
  flowerId: string;
  quantity: number;
}

export interface Bouquet {
  id: string;
  name: string;
  price: number;
  image: string; // Картинка самого букета
  description: string;
  composition: BouquetItem[]; // Состав букета (id цветка и количество)
  createdAt: string;
}

export interface SaleRecord {
  id: string;
  date: string; // ISO string
  totalAmount: number;
  itemsCount: number;
}

export interface RequestItem {
  flowerId: string;
  name: string;
  quantity: number;
  customPrice: number;
  image: string;
}

export interface PurchaseRequest {
  id: string;
  createdAt: string;
  completedAt?: string | null; // Добавили дату завершения
  status: 'active' | 'completed'; // Статус заявки
  totalAmount: number; // Итоговая сумма
  items: RequestItem[];
  storeId?: string;
}

export interface OperationItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  basePrice?: number; // Цена до применения скидки
  purchasePrice?: number;
  details?: string;
  typeId?: string; // <--- Добавили
}

export type OperationType = 'sale' | 'purchase' | 'defect';

export type PaymentMethod = 'cash' | 'noncash';

export interface OperationRecord {
  id: string;
  type: OperationType;
  date: string;
  amount: number;
  itemsCount: number;
  items?: OperationItem[];
  discountPercent?: number;
  paymentMethod?: PaymentMethod;
  storeId?: string;
  employeeId?: string;
  employeeName?: string;
  isArchived?: boolean;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  passwordHash?: string;
  role: Role;
  ownerId?: string;
  storeIds?: string[];
  baseSalary?: number;
  createdAt: string;
}

export type DashboardWidgetId =
  | 'sales-today'
  | 'purchases-today'
  | 'stock-list'
  | 'profit'
  | 'popular-today'
  | 'recent-sales'
  | 'planned-orders'
  | 'revenue-comparison';

export type DashboardWidgetSize = 'square' | 'wide' | 'large';

export type DashboardWidgetSizes = Partial<Record<DashboardWidgetId, DashboardWidgetSize>>;

export interface DashboardWidgetSettings {
  widgets: DashboardWidgetId[];
  sizes?: DashboardWidgetSizes;
}

export interface UserPageSettings {
  dashboard?: DashboardWidgetSettings;
}

export interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  role: Role;
  ownerId?: string;
  storeIds: string[];
}

export interface JwtPayload {
  sub: string;
  firstName: string;
  lastName: string;
  role: Role;
  ownerId?: string;
  storeIds: string[];
  iat: number;
  exp: number;
}

export interface Store {
  id: string;
  ownerId: string;
  name: string;
  address?: string;
  createdAt: string;
}

export type InviteStatus = 'active' | 'used' | 'revoked' | 'expired';

export type StoredInviteStatus = Exclude<InviteStatus, 'expired'>;

export interface StoreInvite {
  id: string;
  token: string;
  ownerId: string;
  status: StoredInviteStatus;
  createdAt: string;
  expiresAt: string;
  baseSalary?: number;
  usedBy?: string;
  usedAt?: string;
}

export interface InviteState {
  invite: StoreInvite | null;
  status: InviteStatus | 'missing';
}

export type SubscriptionPlanId = 'trial' | 'monthly' | 'yearly';

export interface Subscription {
  planId: SubscriptionPlanId;
  isTrial: boolean;
  trialUsed: boolean;
  startedAt: string;
  expiresAt: string;
}

export interface WorkShift {
  id: string;
  ownerId: string;
  storeId: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
}

export type ReminderOffsetDays = 1 | 3 | 7;

export interface ReminderItem {
  flowerId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Reminder {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD — дата события
  time: string; // HH:MM — время напоминания
  offsetDays: ReminderOffsetDays;
  items: ReminderItem[];
  createdAt: string;
}

export type AppNotificationType = 'reminder' | 'low-stock';

export interface AppNotification {
  id: string;
  type: AppNotificationType;
  title: string;
  message: string;
  href: string;
  createdAt: string;
}
