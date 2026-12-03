'use client';

import { useEffect, useState } from 'react';
import { TEXT } from '@/data/text';
import { THEME_KEY } from '@/lib/storage';

const SUN = '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>';
const MOON = '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>';

const currentTheme = (): 'light' | 'dark' => {
  const forced = document.documentElement.dataset.theme;
  if (forced === 'light' || forced === 'dark') return forced;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/** Açıq/tünd tema. İlkin tema <head>-dəki kiçik skript ilə (flaş olmasın deyə) qoyulur, bax: app/layout.tsx */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const sync = () => setDark(currentTheme() === 'dark');
    sync();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const toggle = () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { window.localStorage.setItem(THEME_KEY, next); } catch { /* gizli rejim */ }
    setDark(next === 'dark');
  };

  return (
    <button className="icon-btn" type="button" onClick={toggle} aria-pressed={dark} aria-label={dark ? TEXT.ui.themeToLight : TEXT.ui.themeToDark}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: dark ? SUN : MOON }} />
      <span className="tool__label">Tema</span>
    </button>
  );
}
