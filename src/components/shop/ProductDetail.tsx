'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { ProductCard } from '@/components/listing/ProductCard';
import { ProductImage } from '@/components/ui/ProductImage';
import { TEXT } from '@/data/text';
import { useCartActions } from '@/hooks/useCartActions';
import { discountPct, money } from '@/lib/format';
import type { Product } from '@/types';

const BASKET = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21 7H6.2" /><circle cx="9.5" cy="20" r="1.5" /><circle cx="17.5" cy="20" r="1.5" />
  </svg>
);

interface Props {
  product: Product;
  /** Məhsulun alt kateqoriyasının səhifəsi */
  subHref: string;
  related: readonly Product[];
}

/** Məhsul detalı səhifəsi: şəkil, ad, qiymət, səbətə əlavə, rəylər və oxşar məhsullar */
export function ProductDetail({ product: p, subHref, related }: Props) {
  const { add } = useCartActions();
  const artRef = useRef<HTMLDivElement>(null);
  const d = discountPct(p);
  const T = TEXT.product;

  return (
    <>
      <section className="pdp__main" aria-labelledby="pdpName">
        <div className="pdp__gallery">
          <ul className="pdp__thumbs" aria-hidden="true">
            <li className="is-active"><ProductImage product={p} size={96} /></li>
          </ul>
          <div className="pdp__art" ref={artRef}>
            {p.old && <span className="pdp__badge" aria-label={`${d}% endirim`}>−{d}%</span>}
            <ProductImage product={p} size={640} priority />
          </div>
        </div>

        <div className="pdp__info">
          <p className="pdp__cat">{T.category}: <Link href={subHref}>{p.sub}</Link></p>
          <h1 id="pdpName">{p.name}</h1>
          <p className="pdp__meta">{T.size}: <b>{p.size}</b></p>

          <div className="pdp__buy">
            <p className={`pdp__price${p.old ? ' is-sale' : ''}`}>
              <strong>{money(p.price)}</strong>
              {p.old && <s><span className="sr-only">köhnə qiymət </span>{money(p.old)}</s>}
            </p>
            <button
              className="btn btn--primary pdp__add"
              type="button"
              onClick={() => add(p.id, { rect: artRef.current?.querySelector('.pimg')?.getBoundingClientRect() ?? null, size: 120 })}
            >
              {BASKET}
              <span>{T.add}</span>
            </button>
          </div>
          {p.old && <p className="save-note">{T.save(money(p.old - p.price), d)}</p>}
          <p className="pdp__note"><span aria-hidden="true">i</span>{T.priceNote}</p>
        </div>
      </section>

      <section className="pdp__reviews" aria-labelledby="pdpReviews">
        <h2 id="pdpReviews">{T.reviews}</h2>
        <p className="pdp__rating">
          <span className="pdp__stars" aria-hidden="true">★★★★★</span>
          <b>0.0</b> <span>• {T.ratings(0)}</span>
        </p>
        <div className="pdp__rcard">
          <span className="pdp__rinfo" aria-hidden="true">i</span>
          <p>{T.reviewNote}</p>
        </div>
      </section>

      {related.length > 0 && (
        <section className="pdp__related" aria-labelledby="pdpRelated">
          <h2 id="pdpRelated">{T.related}</h2>
          <ul className="plist">
            {related.map((r, i) => <ProductCard key={r.id} product={r} index={i} />)}
          </ul>
        </section>
      )}
    </>
  );
}
