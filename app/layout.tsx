import './globals.css';
import { ThemeProvider } from '../providers/ThemeProvider';
import { UserProvider } from '../providers/UserProvider';
import { ToastProvider } from '../providers/ToastProvider'; // <--- Импорт
import { MainLayout } from '../components/layout/MainLayout/MainLayout';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
      <html lang="ru" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var r=localStorage.getItem('theme');var s='light';var y='flat';if(r==='dark'||r==='light'||r==='liquid'){s=r==='dark'?'dark':'light';y=r==='liquid'?'liquid':'flat'}else if(r){var p=JSON.parse(r);if(p&&p.scheme==='dark')s='dark';if(p&&p.style==='liquid')y='liquid'}var d=document.documentElement;if(s==='dark'){d.classList.add('dark');d.style.colorScheme='dark'}else{d.style.colorScheme='light'}if(y==='liquid'){d.classList.add('liquid')}}catch(e){}})();`,
          }}
        />
      </head>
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