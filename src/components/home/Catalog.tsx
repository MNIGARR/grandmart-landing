'use client';

import Link from 'next/link';
import { useShop } from '@/components/providers/ShopProvider';
import { useUI } from '@/components/providers/UIProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { Section } from '@/components/ui/Section';
import { PRODUCTS } from '@/data/products';
import { TEXT } from '@/data/text';
import { useCartActions } from '@/hooks/useCartActions';
import { consumeDragClick } from '@/lib/dragState';
import { discountPct, money } from '@/lib/format';
import type { Product } from '@/types';

const DISCOUNTED = PRODUCTS.filter((p) => p.old).sort((a, b) => discountPct(b) - discountPct(a));
/** Ana səhifədə yalnız ən böyük endirimlər (masaüstündə bir sıra) */
const VISIBLE = DISCOUNTED.slice(0, 6);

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

/** Endirimli məhsullar. Məhsulu siçanla tutub arabaya sürüşdürmək olar (bax: DragToCart) */
export function Catalog() {
  return (
    <Section id="katalog" titleId="catalogTitle" eyebrow={TEXT.catalog.eyebrow} title={TEXT.catalog.title} lead={TEXT.catalog.lead}>
      <div className="shelf">
        <ul className="shelf__grid" id="shelfGrid">
          {VISIBLE.map((p, i) => <Slot key={p.id} p={p} index={i} />)}
        </ul>
      </div>
      <div className="shelf-more">
        <Link className="btn btn--primary" href="/endirimler">{TEXT.catalog.allSale(DISCOUNTED.length)}</Link>
        <Link className="btn btn--ghost" href="/k/all">{TEXT.catalog.allProducts}</Link>
      </div>
    </Section>
  );
}
