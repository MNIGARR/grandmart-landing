import { CATEGORY_BY_ID } from '@/data/categories';
import { PRODUCTS } from '@/data/products';
import { slugify } from '@/lib/format';
import type { CategoryId, CategoryNode, Product } from '@/types';

export interface SubCategory {
  name: string;
  slug: string;
  /** Düyündə və onun alt səviyyələrindəki məhsulların sayı */
  count: number;
  children: SubCategory[];
}

const build = (cat: CategoryId, nodes: readonly CategoryNode[]): SubCategory[] =>
  nodes.map((n) => {
    const children = build(cat, n.children ?? []);
    const own = PRODUCTS.filter((p) => p.cat === cat && p.sub === n.name).length;
    return { name: n.name, slug: slugify(n.name), count: children.reduce((sum, c) => sum + c.count, own), children };
  });

/** Kateqoriyanın birinci səviyyə alt kateqoriyaları */
export const subsOf = (cat: CategoryId): SubCategory[] => build(cat, CATEGORY_BY_ID[cat].children);

const walk = (nodes: SubCategory[], parents: SubCategory[]): SubCategory[][] =>
  nodes.flatMap((n) => [[...parents, n], ...walk(n.children, [...parents, n])]);

/** Bütün səviyyələrdəki düyünlər, hər biri kökdən özünə qədər yol kimi */
export const pathsOf = (cat: CategoryId): SubCategory[][] => walk(subsOf(cat), []);

export const findSub = (cat: CategoryId, slug: string): SubCategory | undefined => pathsOf(cat).map((p) => p[p.length - 1]).find((s) => s.slug === slug);

/** Kökdən adı verilən alt kateqoriyaya qədər olan yol */
export const pathTo = (cat: CategoryId, name: string): SubCategory[] => pathsOf(cat).find((p) => p[p.length - 1].name === name) ?? [];

export const isCategoryId = (v: string): v is CategoryId => v in CATEGORY_BY_ID;

/** Kateqoriya səhifəsinin ünvanı: /k/home və ya /k/home/temizlik-vasiteleri */
export const categoryHref = (cat: CategoryId | 'all', subSlug?: string): string =>
  `/k/${cat}${subSlug ? `/${subSlug}` : ''}`;

export function productsInCategory(cat: CategoryId | 'all', sub?: string | null): Product[] {
  // alt kateqoriya seçiləndə onun alt səviyyələrinin məhsulları da göstərilir
  const names = sub && cat !== 'all' ? new Set(pathsOf(cat).filter((p) => p.some((n) => n.name === sub)).map((p) => p[p.length - 1].name)) : null;
  return PRODUCTS.filter((p) => (cat === 'all' || p.cat === cat) && (!names || names.has(p.sub)));
}
