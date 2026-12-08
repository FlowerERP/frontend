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

export interface OperationRecord {
  id: string;
  type: 'sale' | 'purchase' | 'defect'; // <--- Должно быть
  date: string;
  amount: number;
  itemsCount: number;
  items?: OperationItem[];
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
}

export interface OperationItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  purchasePrice?: number;
  details?: string;
  typeId?: string; // <--- Добавили
}

export interface OperationRecord {
  id: string;
  type: 'sale' | 'purchase' | 'defect';
  date: string;
  amount: number;
  itemsCount: number;
  items?: OperationItem[]; // <--- Добавили детализацию
}