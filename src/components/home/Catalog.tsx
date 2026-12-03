'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { useUI } from '@/components/providers/UIProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { Section } from '@/components/ui/Section';
import { PRODUCTS } from '@/data/products';
import { TEXT } from '@/data/text';
import { useCartActions } from '@/hooks/useCartActions';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { consumeDragClick } from '@/lib/dragState';
import { discountPct, money } from '@/lib/format';
import type { Product } from '@/types';

const DISCOUNTED = PRODUCTS.filter((p) => p.old).sort((a, b) => discountPct(b) - discountPct(a));

function Slot({ p, index }: { p: Product; index: number }) {
  const { favIds } = useShop();
  const { openProduct } = useUI();
  const { add, favorite } = useCartActions();
  const d = discountPct(p);

  return (
    <li className="slot enter" data-id={p.id} style={{ '--n': index } as React.CSSProperties}>
      <div className="slot__stage">
        <button
          className="item"
          type="button"
          data-id={p.id}
          aria-label={TEXT.catalog.details(p.name, money(p.price))}
          onClick={() => { if (!consumeDragClick()) openProduct(p.id); }}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        >
          <span className="item__front" aria-hidden="true"><ProductImage product={p} size={240} /></span>
        </button>
        <span className="stamp" aria-label={`${d}% endirim`}>−{d}%</span>
      </div>
      <div className="slot__lip" aria-hidden="true" />
      <div className="tag tag--sale">
        <p className="tag__name">{p.name} <span className="tag__size">{p.size}</span></p>
        <p className="tag__price">
          <strong>{money(p.price)}</strong>
          <s><span className="sr-only">köhnə qiymət </span>{money(p.old ?? p.price)}</s>
        </p>
        <div className="tag__actions">
          <button className="tag__btn tag__btn--fav" type="button" aria-pressed={favIds.has(p.id)} aria-label={TEXT.catalog.favAdd(p.name)} onClick={() => favorite(p.id)}>♥</button>
          <button
            className="tag__btn tag__btn--add"
            type="button"
            aria-label={TEXT.catalog.addTo(p.name)}
            onClick={(e) => add(p.id, { from: e.currentTarget.closest('.slot')?.querySelector('.item__front') })}
          >+</button>
        </div>
      </div>
    </li>
  );
}

/** Bir sıralı karusel: ox düymələri ekrana sığan qədər məhsul irəli/geri sürüşdürür */
function useCarousel() {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = useCallback(() => {
    const el = ref.current;
    if (el) setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update); // ilk ölçmə də buradan gəlir
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);
  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  return { ref, edge, go, update };
}

/** Endirimli məhsullar. Məhsulu siçanla tutub arabaya sürüşdürmək olar (bax: DragToCart) */
export function Catalog() {
  const { ref, edge, go, update } = useCarousel();
  return (
    <Section id="katalog" titleId="catalogTitle" eyebrow={TEXT.catalog.eyebrow} title={TEXT.catalog.title} lead={TEXT.catalog.lead}>
      <div className="shelf carousel">
        <button className="carousel__arrow carousel__arrow--prev" type="button" aria-label="Əvvəlki məhsullar" disabled={edge.start} onClick={() => go(-1)}>‹</button>
        <ul className="shelf__grid" id="shelfGrid" ref={ref} onScroll={update}>
          {DISCOUNTED.map((p, i) => <Slot key={p.id} p={p} index={Math.min(i, 6)} />)}
        </ul>
        <button className="carousel__arrow carousel__arrow--next" type="button" aria-label="Növbəti məhsullar" disabled={edge.end} onClick={() => go(1)}>›</button>
      </div>
    </Section>
  );
}
