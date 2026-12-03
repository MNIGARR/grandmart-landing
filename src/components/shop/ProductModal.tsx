'use client';

import { useRef } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { useUI } from '@/components/providers/UIProvider';
import { CloseButton, Dialog } from '@/components/ui/Dialog';
import { ProductImage } from '@/components/ui/ProductImage';
import { CATEGORY_BY_ID } from '@/data/categories';
import { PRODUCT_BY_ID } from '@/data/products';
import { TEXT } from '@/data/text';
import { useCartActions } from '@/hooks/useCartActions';
import { discountPct, money } from '@/lib/format';

/** Məhsul detalı: qiymət, qənaət, səbətə at / sevimlilər */
export function ProductModal() {
  const { productId, closeProduct } = useUI();
  const { favIds } = useShop();
  const { add, favorite } = useCartActions();
  const artRef = useRef<HTMLDivElement>(null);
  const p = productId ? PRODUCT_BY_ID[productId] : null;

  return (
    <Dialog open={!!p} onClose={closeProduct} className="modal" labelledBy="pmName">
      {p && (() => {
        const d = discountPct(p);
        const fav = favIds.has(p.id);
        return (
          <div className="modal__body">
            <CloseButton onClick={closeProduct} />
            <div className="modal__art" ref={artRef}>
              <span className="emoji" aria-hidden="true"><ProductImage product={p} size={360} priority /></span>
              {p.old && <span className="stamp">−{d}%</span>}
            </div>
            <div className="modal__info">
              <span className="modal__cat">{CATEGORY_BY_ID[p.cat].name}</span>
              <h2 id="pmName">{p.name}</h2>
              <span className="modal__size">{p.size}</span>
              <div className="modal__price"><strong>{money(p.price)}</strong>{p.old && <s>{money(p.old)}</s>}</div>
              {p.old && <span className="save-note">{TEXT.product.save(money(p.old - p.price), d)}</span>}
              <div className="modal__actions">
                <button
                  className="btn btn--primary"
                  type="button"
                  onClick={() => {
                    const rect = artRef.current?.querySelector('.pimg')?.getBoundingClientRect() ?? null;
                    closeProduct();
                    add(p.id, { rect, size: 120 });
                  }}
                >
                  <span aria-hidden="true">＋</span> <span>{TEXT.product.add}</span>
                </button>
                <button className="btn btn--ghost" type="button" aria-pressed={fav} onClick={() => favorite(p.id)}>
                  <span aria-hidden="true">{fav ? '♥' : '♡'}</span> {fav ? TEXT.product.unfav : TEXT.product.fav}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </Dialog>
  );
}
