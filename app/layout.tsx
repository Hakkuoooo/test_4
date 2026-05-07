import type { Metadata } from 'next';
import { StoreProvider } from '@/store/Provider';
import { ToastProvider } from '@/components/ui/Toast';
import { QueryProvider } from './query-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Collab SaaS',
  description: 'Multi-tenant collaboration platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <QueryProvider>
            <ToastProvider>{children}</ToastProvider>
          </QueryProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
