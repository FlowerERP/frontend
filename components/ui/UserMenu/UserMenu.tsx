'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Archive,
  CreditCard,
  LifeBuoy,
  LogOut,
  Settings,
  Store as StoreIcon,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { useUser } from '../../../providers/UserProvider';
import { Button } from '../button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu';

const ROLE_LABELS = {
  owner: 'Владелец',
  florist: 'Флорист',
} as const;

export const UserMenu = () => {
  const router = useRouter();
  const { user, logout } = useUser();

  if (!user) return null;

  const displayName = `${user.firstName} ${user.lastName}`.trim();
  const initial = user.firstName.trim().charAt(0).toUpperCase() || '?';
  const isOwner = user.role === 'owner';

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          size="icon"
          className="shrink-0 rounded-full"
          tabIndex={-1}
          aria-label="Меню пользователя"
        >
          {initial}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="font-medium">{displayName}</div>
          <div className="text-xs text-muted-foreground">{ROLE_LABELS[user.role]}</div>
        </DropdownMenuLabel>

        {isOwner && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile" tabIndex={-1}>
                <UserIcon />
                Профиль
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/stores" tabIndex={-1}>
                <StoreIcon />
                Магазины
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/employees" tabIndex={-1}>
                <Users />
                Сотрудники
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/archive" tabIndex={-1}>
                <Archive />
                Архивные данные
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/settings" tabIndex={-1}>
                <Settings />
                Настройки
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/subscription" tabIndex={-1}>
                <CreditCard />
                Подписка
              </Link>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/support" tabIndex={-1}>
            <LifeBuoy />
            Поддержка
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" tabIndex={-1} onSelect={handleLogout}>
          <LogOut />
          Выйти
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
