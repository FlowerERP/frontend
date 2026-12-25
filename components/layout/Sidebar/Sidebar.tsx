'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Flower2 } from 'lucide-react';
import { NAVIGATION } from '../../../lib/constants';
import { useUser } from '../../../providers/UserProvider';
import { useTheme } from '../../../providers/ThemeProvider';
import {
  Sidebar as ShadcnSidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '../../ui/sidebar';

export const Sidebar = () => {
  const pathname = usePathname();
  const { role, user } = useUser();
  const { style } = useTheme();

  if (!user || !role) return null;

  const displayName = `${user.firstName} ${user.lastName}`.trim();
  const initial = user.firstName.trim().charAt(0).toUpperCase() || '?';

  return (
    <ShadcnSidebar collapsible="icon" variant={style === 'liquid' ? 'floating' : 'sidebar'}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="Flower Shop">
              <Link href="/">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Flower2 className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Flower Shop</span>
                  <span className="truncate text-xs text-sidebar-foreground/70">Магазин</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {NAVIGATION.map((group, index) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(role));
          if (visibleItems.length === 0) return null;

          return (
            <SidebarGroup key={index}>
              {group.title && <SidebarGroupLabel>{group.title}</SidebarGroupLabel>}
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => {
                    const Icon = item.icon;

                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton
                          asChild
                          isActive={pathname === item.href || pathname.startsWith(`${item.href}/`)}
                          tooltip={item.label}
                        >
                          <Link href={item.href} tabIndex={-1}>
                            <Icon />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip={displayName}>
              <Link href="/profile" tabIndex={-1}>
                <div className="flex size-8 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold">
                  {initial}
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{displayName}</span>
                  <span className="truncate text-xs text-sidebar-foreground/70">
                    {role === 'owner' ? 'Владелец' : 'Флорист'}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </ShadcnSidebar>
  );
};
