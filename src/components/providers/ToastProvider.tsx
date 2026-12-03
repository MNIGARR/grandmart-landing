'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

type ToastType = 'info' | 'success';
interface ToastItem {
  id: number;
  msg: string;
  type: ToastType;
  icon: string;
  leaving: boolean;
}
type ToastFn = (msg: string, type?: ToastType, icon?: string, ms?: number) => void;

const ToastContext = createContext<ToastFn | null>(null);
const MAX_VISIBLE = 3;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const toast = useCallback<ToastFn>((msg, type = 'info', icon = 'i', ms = 3200) => {
    const id = ++seq.current;
    setItems((list) => [...list, { id, msg, type, icon, leaving: false }].slice(-MAX_VISIBLE));
    window.setTimeout(() => setItems((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t))), ms);
    window.setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), ms + 500);
  }, []);

  const value = useMemo(() => toast, [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast toast--${t.type}${t.leaving ? ' is-leaving' : ''}`}>
            <span className="emoji" aria-hidden="true">{t.icon}</span>
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastFn {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast yalnız <ToastProvider> daxilində istifadə olunur');
  return ctx;
}
