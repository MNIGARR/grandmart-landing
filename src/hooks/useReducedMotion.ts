'use client';

import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

/** İstifadəçi "hərəkəti azalt" seçibsə true. SSR zamanı false qaytarır. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}

/** Hadisə işləyicilərində (render xaricində) istifadə üçün */
export const prefersReducedMotion = (): boolean => typeof window !== 'undefined' && window.matchMedia(QUERY).matches;
