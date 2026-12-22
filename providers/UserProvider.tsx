'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Role, SessionUser, Store, Subscription } from '../lib/types';
import {
  getCachedSessionUser,
  logout as logoutSession,
  subscribeToAuth,
  verifySession,
} from '../lib/services/auth';
import {
  getStoresForUser,
  resolveActiveStoreId,
  setActiveStore as persistActiveStore,
  subscribeToStores,
} from '../lib/services/stores';
import {
  getSubscription,
  getSubscriptionOwnerId,
  isSubscriptionActive,
  subscribeToSubscription,
} from '../lib/services/subscription';
import { syncWorkspace } from '../lib/services/workspace';

interface UserContextType {
  user: SessionUser | null;
  role: Role | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  stores: Store[];
  activeStoreId: string | null;
  activeStore: Store | null;
  subscription: Subscription | null;
  hasActiveSubscription: boolean;
  setActiveStore: (storeId: string) => void;
  refreshAuth: () => Promise<void>;
  logout: () => void;
}

const UserContext = createContext<UserContextType>({
  user: null,
  role: null,
  isAuthenticated: false,
  isHydrated: false,
  stores: [],
  activeStoreId: null,
  activeStore: null,
  subscription: null,
  hasActiveSubscription: false,
  setActiveStore: () => {},
  refreshAuth: async () => {},
  logout: () => {},
});

export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [stores, setStores] = useState<Store[]>([]);
  const [activeStoreId, setActiveStoreId] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);

  const applyUser = useCallback((sessionUser: SessionUser | null) => {
    setUser(sessionUser);

    if (!sessionUser) {
      setStores([]);
      setActiveStoreId(null);
      setSubscription(null);
      return;
    }

    const accessibleStores = getStoresForUser(sessionUser);
    const resolvedActiveId = resolveActiveStoreId(accessibleStores, sessionUser.id);
    setStores(accessibleStores);
    setActiveStoreId(resolvedActiveId);
    setSubscription(getSubscription(getSubscriptionOwnerId(sessionUser)));
  }, []);

  const refreshAuth = useCallback(async () => {
    const sessionUser = await verifySession();

    if (sessionUser) {
      syncWorkspace();
      const freshUser = getCachedSessionUser() ?? sessionUser;
      const latestSession = freshUser.id === sessionUser.id ? freshUser : sessionUser;
      applyUser(latestSession);
    } else {
      applyUser(null);
    }

    setIsHydrated(true);
  }, [applyUser]);

  useEffect(() => {
    const handleAuthChange = () => {
      void refreshAuth();
    };

    const queued = Promise.resolve().then(handleAuthChange);
    const unsubscribeAuth = subscribeToAuth(handleAuthChange);
    const unsubscribeStores = subscribeToStores(handleAuthChange);
    const unsubscribeSubscription = subscribeToSubscription(handleAuthChange);

    return () => {
      unsubscribeAuth();
      unsubscribeStores();
      unsubscribeSubscription();
      void queued;
    };
  }, [refreshAuth]);

  const setActiveStore = useCallback((storeId: string) => {
    const currentUser = getCachedSessionUser();
    if (!currentUser) return;

    const accessibleStores = getStoresForUser(currentUser);
    if (!accessibleStores.some((store) => store.id === storeId)) return;

    persistActiveStore(currentUser.id, storeId);
    setActiveStoreId(storeId);
  }, []);

  const logout = useCallback(() => {
    logoutSession();
    applyUser(null);
  }, [applyUser]);

  const value = useMemo<UserContextType>(() => {
    const activeStore = stores.find((store) => store.id === activeStoreId) ?? null;

    return {
      user,
      role: user?.role ?? null,
      isAuthenticated: Boolean(user),
      isHydrated,
      stores,
      activeStoreId,
      activeStore,
      subscription,
      hasActiveSubscription: isSubscriptionActive(subscription),
      setActiveStore,
      refreshAuth,
      logout,
    };
  }, [user, isHydrated, stores, activeStoreId, subscription, setActiveStore, refreshAuth, logout]);

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};

export const useUser = () => useContext(UserContext);
