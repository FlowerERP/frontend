'use client';

import { useScrollDirection } from '../../../lib/hooks/useScrollDirection';
import { ThemeSwitcher } from '../../ui/ThemeSwitcher/ThemeSwitcher';
import { NotificationsMenu } from '../../ui/NotificationsMenu/NotificationsMenu';
import { UserMenu } from '../../ui/UserMenu/UserMenu';
import { StoreSelector } from './StoreSelector';
import { SidebarTrigger } from '../../ui/sidebar';
import { Separator } from '../../ui/separator';

export const Header = () => {
  const { isScrollingDown } = useScrollDirection();

  return (
    <header
      className={`sticky top-0 z-20 flex h-14 min-w-0 shrink-0 items-center gap-1.5 border-b bg-background/80 px-3 backdrop-blur transition-transform sm:gap-2 sm:px-4 print:hidden ${isScrollingDown ? '-translate-y-full' : 'translate-y-0'}`}
    >
      <SidebarTrigger className="shrink-0" />
      <Separator
        orientation="vertical"
        className="mr-1 hidden h-4 sm:block data-[orientation=vertical]:h-4"
      />
      <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2 md:gap-3">
        <StoreSelector />
        <ThemeSwitcher />
        <NotificationsMenu />
        <UserMenu />
      </div>
    </header>
  );
};
