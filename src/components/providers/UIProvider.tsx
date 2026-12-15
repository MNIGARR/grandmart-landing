'use client';

import { useRouter } from 'next/navigation';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface UIContextValue {
  cartOpen: boolean;
  /** Məhsul detalı səhifəsinə keçir (/mehsul/<id>) */
  openProduct: (id: string) => void;
  openCart: () => void;
  closeCart: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

/** Səbət panelinin vəziyyəti və məhsul səhifəsinə keçid */
export function UIProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [cartOpen, setCartOpen] = useState(false);

  const value = useMemo<UIContextValue>(() => ({
    cartOpen,
    openProduct: (id) => router.push(`/mehsul/${id}`),
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false)
  }), [cartOpen, router]);

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI(): UIContextValue {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI yalnız <UIProvider> daxilində istifadə olunur');
  return ctx;
}
