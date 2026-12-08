import './globals.css';
import { ThemeProvider } from '../providers/ThemeProvider';
import { UserProvider } from '../providers/UserProvider';
import { ToastProvider } from '../providers/ToastProvider'; // <--- Импорт
import { MainLayout } from '../components/layout/MainLayout/MainLayout';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
      <html lang="ru" suppressHydrationWarning>
      <body>
      <ThemeProvider>
        <UserProvider>
          <ToastProvider> {/* <--- Обертка */}
            <MainLayout>{children}</MainLayout>
          </ToastProvider>
        </UserProvider>
      </ThemeProvider>
      </body>
      </html>
  );
}