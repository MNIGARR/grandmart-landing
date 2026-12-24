'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useShop } from '@/components/providers/ShopProvider';
import { useUI } from '@/components/providers/UIProvider';
import { Arrow } from '@/components/ui/Arrow';
import { ProductImage } from '@/components/ui/ProductImage';
import { PRODUCT_BY_ID } from '@/data/products';
import { TEXT } from '@/data/text';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { money } from '@/lib/format';

const BUMP: Keyframe[] = [
  { transform: 'none' },
  { transform: 'translateY(5px) rotate(-4deg) scale(1.06, .94)' },
  { transform: 'translateY(-4px) rotate(3deg)' },
  { transform: 'translateY(1px) rotate(-1deg)' },
  { transform: 'none' }
];

/** Məhsulların göstərildiyi sahələr: bunlardan biri ekranda olanda araba zolağı görünür */
const PRODUCT_AREAS = '#katalog .shelf, #kampaniyalar .deals, #listing .listing__layout, #listing .promo';

/** true – hazırkı səhifədə məhsullar ekrandadır */
function useProductsOnScreen(): boolean {
  const pathname = usePathname();
  const [seenOn, setSeenOn] = useState<string | null>(null);
  useEffect(() => {
    const onScreen = new Set<Element>();
    // yuxarıdakı başlıq və aşağıdakı zolağın altında qalan hissə "görünür" sayılmır
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); });
      setSeenOn(onScreen.size ? pathname : null);
    }, { rootMargin: '-130px 0px -120px 0px' });
    document.querySelectorAll(PRODUCT_AREAS).forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);
  return seenOn === pathname;
}

/** Ekranın altındakı sabit araba zolağı. Sürüşdürmə zamanı hədəf (drop zone) rolunu oynayır. */
export function CartBar() {
  const { cart, cartTotal, dragHint } = useShop();
  const { openCart } = useUI();
  const visible = useProductsOnScreen();
  const bodyRef = useRef<HTMLDivElement>(null);
  const n = cart.length;
  // Səbət böyüyəndə son vahid "yeni" sayılır (düşmə animasiyası) – əvvəlki say render zamanı state-də izlənir
  const [prevCount, setPrevCount] = useState(n);
  const [growTo, setGrowTo] = useState(-1);
  if (n !== prevCount) {
    setPrevCount(n);
    if (n > prevCount) setGrowTo(n);
  }

  // Yeni məhsul əlavə olunanda araba "silkələnir"
  useEffect(() => {
    if (growTo === n && !prefersReducedMotion()) bodyRef.current?.animate(BUMP, { duration: 520, easing: 'ease-out' });
  }, [growTo, n]);

  const sum = money(cartTotal);
  const headline = dragHint === 'drop' ? TEXT.cart.drop : dragHint === 'dragging' ? TEXT.cart.dragging : n ? TEXT.cart.count(n) : TEXT.cart.empty;
  const units = cart.slice(-3);

  return (
    <div className={`cartbar${visible ? '' : ' is-hidden'}`} id="cartBar" role="region" aria-label={TEXT.cart.regionLabel}>
      <div className="cartbar__inner">
        <div className="cart-art" aria-hidden="true">
          <div className="cart-art__body" ref={bodyRef}>
            <div className="cart-load" id="cartLoad">
              {units.map((id, i) => {
                const rot = ((id.charCodeAt(0) * 7 + i * 13) % 30) - 15;
                const isNew = growTo === n && i === units.length - 1;
                return (
                  <span key={`${i}-${id}`} className={isNew ? 'is-new' : undefined} style={{ '--r': `${rot}deg` } as CSSProperties}>
                    <ProductImage product={PRODUCT_BY_ID[id]} size={48} />
                  </span>
                );
              })}
            </div>
            <span className="cart-tile">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 3.5h2.2l2.1 10.6a1.8 1.8 0 0 0 1.8 1.4h8.5a1.8 1.8 0 0 0 1.8-1.4L20.5 7H5.4" />
                <circle cx="9.2" cy="20" r="1.4" /><circle cx="17.4" cy="20" r="1.4" />
              </svg>
            </span>
          </div>
          <span className="cart-badge" data-zero={n === 0}>{n}</span>
        </div>

        <div className="cartbar__info">
          <p className="cartbar__count">{headline}</p>
          <p className="cartbar__sub">
            <span className="only-mobile">{n ? TEXT.cart.totalLine(sum) : TEXT.cart.hintEmpty}</span>
            <span className="only-desktop">{n ? TEXT.cart.hintFull : TEXT.cart.hintEmpty}</span>
          </p>
        </div>
        <div className="cartbar__total"><span>{TEXT.cart.total}</span><strong>{sum}</strong></div>
        <button
          className="btn btn--primary"
          id="openCart"
          type="button"
          aria-haspopup="dialog"
          aria-label={`${TEXT.cart.view}: ${n ? `${TEXT.cart.count(n)}, ${sum}` : TEXT.cart.empty}`}
          onClick={openCart}
        >
          {TEXT.cart.view}
          <Arrow />
        </button>
      </div>
    </div>
  );
}
