'use client';

import { useEffect } from 'react';

/** Service worker-i yalnız istehsalda (production) qeyd edir; `next dev`-də keş qarışıqlığı olmasın */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}
