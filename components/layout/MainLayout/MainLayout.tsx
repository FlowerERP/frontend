'use client';

import { AuthGate } from '../AuthGate/AuthGate';

export const MainLayout = ({ children }: { children: React.ReactNode }) => {
  return <AuthGate>{children}</AuthGate>;
};
