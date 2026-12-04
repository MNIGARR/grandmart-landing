import type { Metadata } from 'next';
import { CATEGORIES, CATEGORY_BY_ID } from '@/data/categories';
import { TEXT } from '@/data/text';
import { findSub, isCategoryId, pathsOf } from '@/lib/catalog';
import type { CategoryId } from '@/types';

export interface ResolvedCategory {
  cat: CategoryId | 'all';
  /** Alt kateqoriyanın adı */
  sub: string | null;
}

/** URL parametrlərini (cat, slug) kateqoriya və alt kateqoriya adına çevirir; tapılmazsa null */
export function resolveCategory(cat: string, subSlug?: string): ResolvedCategory | null {
  if (cat !== 'all' && !isCategoryId(cat)) return null;
  if (!subSlug) return { cat: cat as CategoryId | 'all', sub: null };
  if (cat === 'all') return null;
  const found = findSub(cat as CategoryId, subSlug);
  return found ? { cat: cat as CategoryId, sub: found.name } : null;
}

export const categoryParams = () => ['all', ...CATEGORIES.map((c) => c.id)].map((cat) => ({ cat }));
export const subCategoryParams = () => CATEGORIES.flatMap((c) => pathsOf(c.id).map((p) => ({ cat: c.id, sub: p[p.length - 1].slug })));

export function categoryMetadata(r: ResolvedCategory | null): Metadata {
  if (!r) return {};
  return { title: r.sub ?? (r.cat === 'all' ? TEXT.listing.all : CATEGORY_BY_ID[r.cat].name) };
}
