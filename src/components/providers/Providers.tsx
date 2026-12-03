'use client';

import type { ReactNode } from 'react';
import { ShopProvider } from './ShopProvider';
import { ToastProvider } from './ToastProvider';
import { UIProvider } from './UIProvider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <ShopProvider>
        <UIProvider>{children}</UIProvider>
      </ShopProvider>
    </ToastProvider>
  );
}
