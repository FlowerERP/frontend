'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Flower2 } from 'lucide-react';
import { useUser } from '../../../providers/UserProvider';
import { Sidebar } from '../Sidebar/Sidebar';
import { Header } from '../Header/Header';
import { SidebarInset, SidebarProvider } from '../../ui/sidebar';

const AUTH_PATHS = ['/login', '/register'];
const SUBSCRIPTION_PATH = '/subscription';
const STORES_PATH = '/stores';
const FLORIST_PATH = '/sales';
const SUPPORT_PATH = '/support';
const REMINDERS_PATH = '/reminders';

const isFloristAllowedPath = (pathname: string): boolean => {
  return (
    pathname === FLORIST_PATH ||
    pathname === SUPPORT_PATH ||
    pathname === REMINDERS_PATH
  );
};

const isPublicPath = (pathname: string): boolean => {
  return AUTH_PATHS.includes(pathname) || pathname.startsWith('/invite/');
};

const resolveNextPath = (): string => {
  if (typeof window === 'undefined') return '/';

  const next = new URLSearchParams(window.location.search).get('next');
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }

  return '/';
};

export const AuthGate = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isHydrated, hasActiveSubscription, stores } = useUser();
  const publicPath = isPublicPath(pathname);
  const isSubscriptionPath = pathname === SUBSCRIPTION_PATH;
  const needsFirstStore = user?.role === 'owner' && stores.length === 0;

  useEffect(() => {
    if (!isHydrated) return;

    if (!user && !publicPath) {
      const next = pathname && pathname !== '/' ? `?next=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${next}`);
      return;
    }

    if (!user) return;

    if (pathname === '/login' || pathname === '/register') {
      router.replace(hasActiveSubscription ? resolveNextPath() : SUBSCRIPTION_PATH);
      return;
    }

    if (!hasActiveSubscription) {
      if (!isSubscriptionPath) {
        router.replace(SUBSCRIPTION_PATH);
      }
      return;
    }

    if (needsFirstStore && pathname !== STORES_PATH && pathname !== SUPPORT_PATH) {
      router.replace(STORES_PATH);
      return;
    }

    if (user.role !== 'owner' && !isFloristAllowedPath(pathname)) {
      router.replace(FLORIST_PATH);
    }
  }, [
    isHydrated,
    user,
    hasActiveSubscription,
    needsFirstStore,
    pathname,
    publicPath,
    isSubscriptionPath,
    router,
  ]);

  if (publicPath) {
    return <>{children}</>;
  }

  if (!isHydrated || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Flower2 className="size-4" /> Загрузка...
        </div>
      </div>
    );
  }

  if (isSubscriptionPath) {
    if (user.role !== 'owner' && hasActiveSubscription) {
      return null;
    }

    return <>{children}</>;
  }

  if (!hasActiveSubscription) {
    return null;
  }

  if (needsFirstStore && pathname !== STORES_PATH && pathname !== SUPPORT_PATH) {
    return null;
  }

  if (user.role !== 'owner' && !isFloristAllowedPath(pathname)) {
    return null;
  }

  return (
    <SidebarProvider>
      <Sidebar />
      <SidebarInset className="min-w-0">
        <Header />
        <div className="flex min-w-0 flex-1 flex-col gap-4 p-3 sm:p-4 md:p-6 print:p-0">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
};
