'use client';

import { useRef, useState } from 'react';
import { useUI } from '@/components/providers/UIProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { BRAND } from '@/data/brand';
import { CATEGORIES } from '@/data/categories';
import { PRODUCTS } from '@/data/products';
import { TEXT } from '@/data/text';
import { useClientValue } from '@/hooks/useClientValue';
import { discountPct, money } from '@/lib/format';
import { weekRange } from '@/lib/week';

const COVER_PRODUCTS = PRODUCTS.filter((p) => p.old).sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 4);
const PAGE_COUNT = CATEGORIES.length + 1;

/** Rəqəmsal broşur: vərəqlənən səhifələr (düymələr, ← → düymələri, toxunuşla sürüşdürmə) */
export function Brochure() {
  const { openProduct } = useUI();
  const [page, setPage] = useState(0);
  const [flip, setFlip] = useState<'next' | 'prev' | null>(null);
  const startX = useRef<number | null>(null);
  const range = useClientValue(() => weekRange(), '');

  const go = (d: number) => {
    const next = Math.min(PAGE_COUNT - 1, Math.max(0, page + d));
    if (next === page) return;
    setPage(next);
    setFlip(d > 0 ? 'next' : 'prev');
  };

  const category = page > 0 ? CATEGORIES[page - 1] : null;
  const items = category ? PRODUCTS.filter((p) => p.cat === category.id) : [];

  return (
    <div className="brochure" aria-labelledby="brochureTitle">
      <div className="brochure__head">
        <div>
          <h3 id="brochureTitle">{TEXT.brochure.title}</h3>
          <p>{range && TEXT.brochure.range(range)}</p>
        </div>
      </div>

      <div
        className="brochure__book"
        tabIndex={0}
        aria-roledescription="broşur"
        aria-label={TEXT.brochure.title}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
        }}
        onPointerDown={(e) => { if (e.pointerType !== 'mouse') startX.current = e.clientX; }}
        onPointerUp={(e) => {
          if (startX.current != null) {
            const dx = e.clientX - startX.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          }
          startX.current = null;
        }}
        onPointerCancel={() => { startX.current = null; }}
      >
        <div key={page} className={`page${page === 0 ? ' page--cover' : ''}${flip ? ` flip-${flip}` : ''}`} aria-live="polite">
          {!category ? (
            <>
              <div className="page__collage" aria-hidden="true">
                {COVER_PRODUCTS.map((p) => <ProductImage key={p.id} product={p} size={160} />)}
              </div>
              <h4>{BRAND.name} · {TEXT.brochure.coverTitle}</h4>
              <p>{range && TEXT.brochure.range(range)}</p>
              <p>{TEXT.brochure.coverText}</p>
            </>
          ) : (
            <>
              <div className="page__band">
                <span className="emoji" aria-hidden="true">{category.icon}</span>
                <div><h4>{category.name}</h4><small>{TEXT.brochure.items(items.length)}</small></div>
              </div>
              <div className="page__grid">
                {items.map((p) => (
                  <button key={p.id} className="page__item" type="button" onClick={() => openProduct(p.id)}>
                    {p.old && <span className="stamp" aria-hidden="true">−{discountPct(p)}%</span>}
                    <span className="emoji" aria-hidden="true"><ProductImage product={p} size={112} /></span>
                    <span>
                      <b>{p.name}</b><span>{money(p.price)}</span>{p.old && <s>{money(p.old)}</s>} <small style={{ color: 'var(--c-muted)' }}>· {p.size}</small>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="brochure__nav">
        <button className="btn btn--ghost btn--sm" type="button" disabled={page === 0} onClick={() => go(-1)}><span aria-hidden="true">←</span> {TEXT.brochure.prev}</button>
        <span className="brochure__count">{TEXT.brochure.page(page + 1, PAGE_COUNT)}</span>
        <button className="btn btn--ghost btn--sm" type="button" disabled={page === PAGE_COUNT - 1} onClick={() => go(1)}>{TEXT.brochure.next} <span aria-hidden="true">→</span></button>
      </div>
    </div>
  );
}
