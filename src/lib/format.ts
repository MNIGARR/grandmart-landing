import { BRAND } from '@/data/brand';
import type { Product } from '@/types';

/** 12345.5 → "12 345,50 ₼" */
export function money(n: number): string {
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '−' : ''}${int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')},${dec} ${BRAND.currency}`;
}

/** Endirim faizi (endirimsiz məhsulda 0) */
export const discountPct = (p: Pick<Product, 'price' | 'old'>): number => (p.old ? Math.round((1 - p.price / p.old) * 100) : 0);

/** Axtarış üçün: kiçik hərf, diakritiklər və Azərbaycan hərfləri latın əsasına salınır */
export function normalize(s: string): string {
  return s
    .toLocaleLowerCase('az')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ə/g, 'e')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ğ/g, 'g')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c');
}

/** "Təmizlik vasitələri" → "temizlik-vasiteleri" (səhifə ünvanları üçün) */
export const slugify = (s: string): string => normalize(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
