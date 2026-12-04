'use client';

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { PRODUCT_BY_ID } from '@/data/products';
import { createPersistedStore } from '@/lib/persisted-store';

type DragHint = null | 'dragging' | 'drop';

interface ShopContextValue {
  /** Səbət: hər vahid üçün bir id (əlavə olunma ardıcıllığı ilə) */
  cart: readonly string[];
  dragHint: DragHint;
  cartTotal: number;
  qtyOf: (id: string) => number;
  addUnit: (id: string) => void;
  removeUnit: (id: string) => void;
  clearCart: () => void;
  setDragHint: (h: DragHint) => void;
}

const knownIds = (raw: unknown): string[] => (Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string' && !!PRODUCT_BY_ID[id]) : []);

// Brauzerdə saxlanan vəziyyət (səbət)
const cartStore = createPersistedStore<string[]>('cart', [], knownIds);

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const cart = useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot);
  const [dragHint, setDragHint] = useState<DragHint>(null);

  const cartTotal = useMemo(() => cart.reduce((sum, id) => sum + PRODUCT_BY_ID[id].price, 0), [cart]);

  const qtyOf = useCallback((id: string) => cart.filter((x) => x === id).length, [cart]);
  const addUnit = useCallback((id: string) => cartStore.set((c) => [...c, id]), []);
  const removeUnit = useCallback((id: string) => cartStore.set((c) => {
    const i = c.lastIndexOf(id);
    return i < 0 ? c : [...c.slice(0, i), ...c.slice(i + 1)];
  }), []);
  const clearCart = useCallback(() => cartStore.set(() => []), []);

  const value = useMemo<ShopContextValue>(() => ({
    cart, dragHint, cartTotal, qtyOf, addUnit, removeUnit, clearCart, setDragHint
  }), [cart, dragHint, cartTotal, qtyOf, addUnit, removeUnit, clearCart]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop yalnız <ShopProvider> daxilində istifadə olunur');
  return ctx;
}
