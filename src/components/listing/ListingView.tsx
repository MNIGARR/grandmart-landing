'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { CATEGORIES, CATEGORY_BY_ID } from '@/data/categories';
import { PRODUCTS } from '@/data/products';
import { TEXT } from '@/data/text';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { categoryHref, pathTo, productsInCategory, subsOf, type SubCategory } from '@/lib/catalog';
import { discountPct } from '@/lib/format';
import type { CategoryId, Product } from '@/types';
import { Select } from '@/components/ui/Select';
import { PriceRange } from './PriceRange';
import { Pagination } from './Pagination';
import { ProductCard } from './ProductCard';

const L = TEXT.listing;
const PAGE_SIZE = 12;
type SortKey = keyof typeof L.sorts;

const SORTERS: Record<SortKey, ((a: Product, b: Product) => number) | null> = {
  pop: null,
  asc: (a, b) => a.price - b.price,
  desc: (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name, 'az'),
  disc: (a, b) => discountPct(b) - discountPct(a)
};

const PROMO = PRODUCTS.filter((p) => p.old).sort((a, b) => discountPct(b) - discountPct(a));

interface Props {
  cat: CategoryId | 'all';
  /** Alt kateqoriyanın adı (slug yox) */
  sub: string | null;
  /** /endirimler səhifəsi süzgəci aktiv vəziyyətdə açır */
  initialSale?: boolean;
}

/**
 * Kateqoriya səhifəsi (Araz üslubunda): breadcrumb, sol panel (ağac, qiymət, süzgəclər),
 * sıralama, məhsul şəbəkəsi və "Endirimli məhsullar" karuseli.
 * Kateqoriya dəyişəndə süzgəclər sıfırlanır (üst komponentdə key ilə).
 */
export function ListingView({ cat, sub, initialSale = false }: Props) {
  const reduced = useReducedMotion();
  const promoRef = useRef<HTMLUListElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const base = useMemo(() => productsInCategory(cat, sub), [cat, sub]);
  const bounds = useMemo(() => {
    const prices = base.map((p) => p.price);
    if (!prices.length) return { lo: 0, hi: 1 }; // boş kateqoriya
    const lo = Math.floor(Math.min(...prices));
    return { lo, hi: Math.max(lo + 1, Math.ceil(Math.max(...prices))) };
  }, [base]);

  const [range, setRange] = useState<[number, number]>([bounds.lo, bounds.hi]);
  const [sale, setSale] = useState(initialSale);
  const [sort, setSort] = useState<SortKey>('pop');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const category = cat === 'all' ? null : CATEGORY_BY_ID[cat];
  const title = initialSale ? TEXT.catalog.title : (sub ?? category?.name ?? L.all);

  const trail = category && sub ? pathTo(category.id, sub) : [];

  // ağacda yalnız seçilmiş yol açılır
  const branch = (id: CategoryId, nodes: SubCategory[]) => (
    <ul>
      {nodes.map((s) => (
        <li key={s.slug}>
          <Link href={categoryHref(id, s.slug)} aria-current={sub === s.name ? 'page' : undefined} className={s.children.length ? 'has-kids' : undefined} data-open={s.children.length > 0 && trail.some((t) => t.name === s.name) ? '' : undefined}>{s.name}</Link>
          {s.children.length > 0 && trail.some((t) => t.name === s.name) && branch(id, s.children)}
        </li>
      ))}
    </ul>
  );

  const items = useMemo(() => {
    let list = base.filter((p) => p.price >= range[0] - 1e-9 && p.price <= range[1] + 1e-9);
    if (sale) list = list.filter((p) => p.old);
    const sorter = SORTERS[sort];
    return sorter ? [...list].sort(sorter) : list;
  }, [base, range, sale, sort]);

  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = items.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // süzgəc və ya sıralama dəyişəndə nəticə dəyişir – 1-ci səhifəyə qayıt
  const changeRange = (v: [number, number]) => { setRange(v); setPage(1); };
  const changeSale = (v: boolean) => { setSale(v); setPage(1); };
  const changeSort = (v: SortKey) => { setSort(v); setPage(1); };
  const goPage = (n: number) => {
    setPage(n);
    topRef.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  };

  const reset = () => { setRange([bounds.lo, bounds.hi]); setSale(false); setSort('pop'); setPage(1); };
  const slidePromo = (dir: number) => {
    const el = promoRef.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <div id="listing">
      <div className="container listing">
        <nav aria-label={L.crumbsLabel}>
          <ol className="crumbs">
            <li><Link href="/">{L.home}</Link></li>
            {category ? (
              <li>{sub ? <Link href={categoryHref(category.id)}>{category.name}</Link> : <span aria-current="page">{category.name}</span>}</li>
            ) : (
              <li><span aria-current="page">{title}</span></li>
            )}
            {category && trail.map((t) => (
              <li key={t.slug}>{t.name === sub ? <span aria-current="page">{t.name}</span> : <Link href={categoryHref(category.id, t.slug)}>{t.name}</Link>}</li>
            ))}
          </ol>
        </nav>

        <button className="btn btn--ghost btn--sm filter-toggle" type="button" aria-expanded={filtersOpen} aria-controls="lsb" onClick={() => setFiltersOpen((o) => !o)}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4" /></svg>
          <span>{L.filters}</span>
        </button>

        <div className="listing__layout">
          <aside className={`lsb${filtersOpen ? ' is-open' : ''}`} id="lsb" aria-label={L.filters}>
            <div>
              <h2 className="lsb__h">{L.category}</h2>
              <ul className="tree">
                <li><Link href={categoryHref('all')} aria-current={!category ? 'page' : undefined}>{L.all}</Link></li>
                {/* kateqoriya seçiləndə yalnız o göstərilir; seçilməyibsə hamısı */}
                {CATEGORIES.filter((c) => !category || c.id === category.id).map((c) => {
                  const active = category?.id === c.id;
                  return (
                    <li key={c.id}>
                      <Link href={categoryHref(c.id)} aria-current={active && !sub ? 'page' : undefined} className="has-kids" data-open={active ? '' : undefined}>{c.name}</Link>
                      {active && branch(c.id, subsOf(c.id))}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h2 className="lsb__h">{L.price}</h2>
              <PriceRange min={bounds.lo} max={bounds.hi} value={range} onChange={changeRange} />
            </div>

            <div>
              <label className="switch"><span>{L.onSale}</span><input type="checkbox" role="switch" checked={sale} onChange={(e) => changeSale(e.target.checked)} /></label>
            </div>
            <button className="btn btn--ghost btn--sm" type="button" onClick={reset}>{L.clear}</button>
          </aside>

          <div ref={topRef} className="listing__main">
            <div className="ltop">
              <div>
                <h1 tabIndex={-1}>{title}</h1>
                <span className="ltop__count">{L.count(items.length)}</span>
              </div>
              <Select
                className="sort"
                aria-label={L.sortLabel}
                value={sort}
                onChange={(v) => changeSort(v as SortKey)}
                options={(Object.keys(L.sorts) as SortKey[]).map((k) => ({ value: k, label: L.sorts[k] }))}
              />
            </div>
            <ul className="plist">
              {items.length ? shown.map((p, i) => <ProductCard key={p.id} product={p} index={i} />) : (
                <li className="plist__empty">
                  <span>{base.length ? L.empty : L.none}</span>
                  {base.length > 0 && <button className="btn btn--primary btn--sm" type="button" onClick={reset}>{L.clear}</button>}
                </li>
              )}
            </ul>
            <Pagination page={current} total={pages} onChange={goPage} />
            <p className="sr-only" aria-live="polite">{L.found(items.length)}</p>
          </div>
        </div>

        <section className="promo" aria-labelledby="promoTitle">
          <div className="promo__head">
            <h2 id="promoTitle">{L.promoTitle}</h2>
            <div className="promo__arrows">
              <button className="icon-btn" type="button" aria-label={L.prev} onClick={() => slidePromo(-1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
              </button>
              <button className="icon-btn" type="button" aria-label={L.next} onClick={() => slidePromo(1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
              </button>
            </div>
          </div>
          <ul className="promo__track" ref={promoRef} tabIndex={0} aria-label={L.promoTitle}>
            {PROMO.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
          </ul>
        </section>
      </div>
    </div>
  );
}
