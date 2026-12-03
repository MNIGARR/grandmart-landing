import { BRAND } from '@/data/brand';

const key = (k: string) => `${BRAND.id}:${k}`;

export function readStorage<T>(k: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key(k));
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeStorage(k: string, value: unknown): void {
  try {
    window.localStorage.setItem(key(k), JSON.stringify(value));
  } catch {
    /* gizli rejim / dolu yaddaş – saxlama vacib deyil */
  }
}

export const THEME_KEY = key('theme');
