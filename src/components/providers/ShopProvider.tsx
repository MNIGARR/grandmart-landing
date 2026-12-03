'use client';

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { PRODUCT_BY_ID } from '@/data/products';
import { createPersistedStore } from '@/lib/persisted-store';

type DragHint = null | 'dragging' | 'drop';

interface ShopContextValue {
  /** Səbət: hər vahid üçün bir id (əlavə olunma ardıcıllığı ilə) */
  cart: readonly string[];
  favIds: ReadonlySet<string>;
  dragHint: DragHint;
  cartTotal: number;
  qtyOf: (id: string) => number;
  addUnit: (id: string) => void;
  removeUnit: (id: string) => void;
  clearCart: () => void;
  /** Sevimlilərə əlavə edilibsə true, çıxarılıbsa false qaytarır */
  toggleFav: (id: string) => boolean;
  setDragHint: (h: DragHint) => void;
}

const knownIds = (raw: unknown): string[] => (Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string' && !!PRODUCT_BY_ID[id]) : []);

// Brauzerdə saxlanan vəziyyət (səbət, sevimlilər)
const cartStore = createPersistedStore<string[]>('cart', [], knownIds);
const favStore = createPersistedStore<string[]>('fav', [], knownIds);

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const cart = useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot);
  const fav = useSyncExternalStore(favStore.subscribe, favStore.getSnapshot, favStore.getServerSnapshot);
  const [dragHint, setDragHint] = useState<DragHint>(null);

  const favIds = useMemo(() => new Set(fav), [fav]);
  const cartTotal = useMemo(() => cart.reduce((sum, id) => sum + PRODUCT_BY_ID[id].price, 0), [cart]);

  const qtyOf = useCallback((id: string) => cart.filter((x) => x === id).length, [cart]);
  const addUnit = useCallback((id: string) => cartStore.set((c) => [...c, id]), []);
  const removeUnit = useCallback((id: string) => cartStore.set((c) => {
    const i = c.lastIndexOf(id);
    return i < 0 ? c : [...c.slice(0, i), ...c.slice(i + 1)];
  }), []);
  const clearCart = useCallback(() => cartStore.set(() => []), []);
  const toggleFav = useCallback((id: string) => {
    const on = !favStore.getSnapshot().includes(id);
    favStore.set((f) => (on ? [...f, id] : f.filter((x) => x !== id)));
    return on;
  }, []);

  const value = useMemo<ShopContextValue>(() => ({
    cart, favIds, dragHint, cartTotal, qtyOf, addUnit, removeUnit, clearCart, toggleFav, setDragHint
  }), [cart, favIds, dragHint, cartTotal, qtyOf, addUnit, removeUnit, clearCart, toggleFav]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop yalnız <ShopProvider> daxilində istifadə olunur');
  return ctx;
}
