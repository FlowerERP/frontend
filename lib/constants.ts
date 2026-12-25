import { 
  BarChart3, 
  ShoppingCart, 
  Package, 
  Sprout,
  PackageSearch,
  Home,
  History,
  Bell
} from 'lucide-react';
import { NavGroup } from './types';

// --- НАВИГАЦИЯ ---
export const NAVIGATION: NavGroup[] = [
  {
    title: 'Обзор',
    items: [
      { id: 'home', label: 'Главная', icon: Home, href: '/', roles: ['owner'] },
      { id: 'stats', label: 'Статистика', icon: BarChart3, href: '/stats', roles: ['owner'] },
    ],
  },
  {
    title: 'Торговля',
    items: [
      { id: 'sales', label: 'Продажи', icon: ShoppingCart, href: '/sales', roles: ['owner', 'florist'] },
      { id: 'purchases', label: 'Закупки', icon: Package, href: '/purchases', roles: ['owner'] },
      { id: 'history', label: 'История операций', icon: History, href: '/history', roles: ['owner'] },
      { id: 'reminders', label: 'Напоминания', icon: Bell, href: '/reminders', roles: ['owner', 'florist'] },
    ],
  },
  {
    title: 'Каталог и склад',
    items: [
      { id: 'assortment', label: 'Ассортимент', icon: Sprout, href: '/assortment', roles: ['owner'] },
      { id: 'stock', label: 'Остатки', icon: PackageSearch, href: '/stock', roles: ['owner'] },
    ],
  },
];

// --- ДАННЫЕ ДЛЯ ДАШБОРДА ---
export interface StatCardData {
  id: string;
  title: string;
  value: string;
  badgeValue: string;
  badgeType: 'positive' | 'negative';
  description: string;
  subtext: string;
  trendIcon: string;
}