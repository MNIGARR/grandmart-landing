'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

interface UIContextValue {
  productId: string | null;
  cartOpen: boolean;
  openProduct: (id: string) => void;
  closeProduct: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

/** Açıq dialoqların (məhsul modalı, səbət paneli) vəziyyəti */
export function UIProvider({ children }: { children: ReactNode }) {
  const [productId, setProductId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const value = useMemo<UIContextValue>(() => ({
    productId,
    cartOpen,
    openProduct: setProductId,
    closeProduct: () => setProductId(null),
    openCart: () => setCartOpen(true),
    closeCart: () => setCartOpen(false)
  }), [productId, cartOpen]);

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI(): UIContextValue {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI yalnız <UIProvider> daxilində istifadə olunur');
  return ctx;
}
