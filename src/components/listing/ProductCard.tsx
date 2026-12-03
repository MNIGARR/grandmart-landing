'use client';

import type { CSSProperties } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { useUI } from '@/components/providers/UIProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { TEXT } from '@/data/text';
import { useCartActions } from '@/hooks/useCartActions';
import { consumeDragClick } from '@/lib/dragState';
import { discountPct, money } from '@/lib/format';
import type { Product } from '@/types';

const BASKET = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21 7H6.2" /><circle cx="9.5" cy="20" r="1.5" /><circle cx="17.5" cy="20" r="1.5" />
  </svg>
);

/** Kateqoriya səhifəsi və "endirimli məhsullar" karuselindəki kart. Foto arabaya sürüşdürülə bilər. */
export function ProductCard({ product: p, index = 0 }: { product: Product; index?: number }) {
  const { favIds } = useShop();
  const { openProduct } = useUI();
  const { add, favorite } = useCartActions();
  const d = discountPct(p);

  return (
    <li
      className="slot pcard enter"
      data-id={p.id}
      style={{ '--n': Math.min(index, 12) } as CSSProperties}
      onClick={() => { if (!consumeDragClick()) openProduct(p.id); }}
    >
      <div className="pcard__media">
        <button
          className="item"
          type="button"
          data-id={p.id}
          aria-label={TEXT.catalog.details(p.name, money(p.price))}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        >
          <span className="item__front" aria-hidden="true"><ProductImage product={p} size={240} /></span>
        </button>
        {p.old && <span className="pcard__badge" aria-label={`${d}% endirim`}>−{d}%</span>}
        <button
          className="pcard__fav"
          type="button"
          aria-pressed={favIds.has(p.id)}
          aria-label={TEXT.catalog.favAdd(p.name)}
          onClick={(e) => { e.stopPropagation(); favorite(p.id); }}
        >♥</button>
      </div>
      <p className="pcard__sub">{p.sub}</p>
      <h3 className="pcard__name">{p.name} <span>{p.size}</span></h3>
      <div className="pcard__buy">
        <p className={`pcard__price${p.old ? ' is-sale' : ''}`}>
          <strong>{money(p.price)}</strong>
          {p.old && <s><span className="sr-only">köhnə qiymət </span>{money(p.old)}</s>}
        </p>
        <button
          className="pcard__add"
          type="button"
          aria-label={TEXT.catalog.addTo(p.name)}
          onClick={(e) => { e.stopPropagation(); add(p.id, { from: e.currentTarget.closest('.pcard')?.querySelector('.item__front') }); }}
        >
          {BASKET}
        </button>
      </div>
    </li>
  );
}
