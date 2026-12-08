import { 
  BarChart3, 
  ShoppingCart, 
  Package, 
  Sprout,
  PackageSearch,
  Home
} from 'lucide-react';
import { NavGroup } from './types';

// --- НАВИГАЦИЯ ---
export const NAVIGATION: NavGroup[] = [
  {
    title: 'Основное',
    items: [
      { id: 'home', label: 'Главная', icon: Home, href: '/', roles: ['owner'] },
      { id: 'stats', label: 'Статистика', icon: BarChart3, href: '/stats', roles: ['owner'] },
    ],
  },
  {
    title: 'Процессы',
    items: [
      { id: 'sales', label: 'Продажи', icon: ShoppingCart, href: '/sales', roles: ['owner', 'florist'] },
      { id: 'purchases', label: 'Закупки', icon: Package, href: '/purchases', roles: ['owner', 'florist'] },
      { id: 'stock', label: 'Остатки', icon: PackageSearch, href: '/stock', roles: ['owner', 'florist'] },
      { id: 'assortment', label: 'Ассортимент', icon: Sprout, href: '/assortment', roles: ['owner'] },
    ],
  },
];

// --- ПОЛЬЗОВАТЕЛЬ ---
export const MOCK_USER = {
  name: 'Елена',
  role: 'owner' as const, 
};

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