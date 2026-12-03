import { CATEGORY_BY_ID } from '@/data/categories';
import { PRODUCTS } from '@/data/products';
import { slugify } from '@/lib/format';
import type { CategoryId, Product } from '@/types';

export interface SubCategory {
  name: string;
  slug: string;
  count: number;
}

/** Kateqoriyanın alt kateqoriyaları (məhsulların ardıcıllığı ilə) */
export function subsOf(cat: CategoryId): SubCategory[] {
  const out: SubCategory[] = [];
  for (const p of PRODUCTS) {
    if (p.cat !== cat) continue;
    const found = out.find((s) => s.name === p.sub);
    if (found) found.count += 1;
    else out.push({ name: p.sub, slug: slugify(p.sub), count: 1 });
  }
  return out;
}

export const findSub = (cat: CategoryId, slug: string): SubCategory | undefined => subsOf(cat).find((s) => s.slug === slug);

export const isCategoryId = (v: string): v is CategoryId => v in CATEGORY_BY_ID;

/** Kateqoriya səhifəsinin ünvanı: /k/home və ya /k/home/temizlik-vasiteleri */
export const categoryHref = (cat: CategoryId | 'all', subSlug?: string): string =>
  `/k/${cat}${subSlug ? `/${subSlug}` : ''}`;

export const productsInCategory = (cat: CategoryId | 'all', sub?: string | null): Product[] =>
  PRODUCTS.filter((p) => (cat === 'all' || p.cat === cat) && (!sub || p.sub === sub));
