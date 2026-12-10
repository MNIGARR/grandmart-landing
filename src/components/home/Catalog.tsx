'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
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

/** Şəffaf fonlu (kəsilmiş) şəkli olan məhsullar: public/products/cut/<id>.webp; qalanları çərçivəli foto kimi qalır */
const CUT = new Set(['apple', 'tomato', 'chicken', 'cheese', 'pasta', 'coffee', 'razor']);
const DISCOUNTED = PRODUCTS.filter((p) => p.old).sort((a, b) => discountPct(b) - discountPct(a));

interface SlotProps { p: Product; index: number; open: boolean; onToggle: () => void; onClose: () => void }

function Slot({ p, index, open, onToggle, onClose }: SlotProps) {
  const { openProduct } = useUI();
  const { add } = useCartActions();
  const d = discountPct(p);

  return (
    <li className={`slot enter${open ? ' is-open' : ''}`} data-id={p.id} style={{ '--n': index } as React.CSSProperties}>
      <div className="slot__stage">
        <button
          className="item"
          type="button"
          data-id={p.id}
          aria-label={TEXT.catalog.details(p.name, money(p.price))}
          aria-expanded={open}
          onClick={() => { if (!consumeDragClick()) onToggle(); }}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        >
          <span className={`item__front${CUT.has(p.id) ? ' is-cut' : ''}`} aria-hidden="true">
            {CUT.has(p.id) ? <Image className="pimg" src={`/products/cut/${p.id}.webp`} alt="" width={240} height={240} draggable={false} /> : <ProductImage product={p} size={240} />}
          </span>
        </button>
        <span className="stamp" aria-label={`${d}% endirim`}>−{d}%</span>
      </div>
      <div className="slot__lip" aria-hidden="true" />
      {/* vitrin etiketi: rəfin kənarında qiymət (məlumat düymənin adında da var) */}
      <span className="slot__price" aria-hidden="true"><b>{money(p.price)}</b><s>{money(p.old ?? p.price)}</s></span>
      {open && (
        <div className="info" role="group" aria-label={p.name}>
          <button className="info__close" type="button" aria-label={TEXT.catalog.close} onClick={onClose}>×</button>
          <p className="info__name">{p.name}</p>
          <p className="info__size">{p.size}</p>
          <p className="info__price">
            <strong>{money(p.price)}</strong>
            <s><span className="sr-only">köhnə qiymət </span>{money(p.old ?? p.price)}</s>
            <em>−{d}%</em>
          </p>
          <div className="info__actions">
            <button className="btn btn--primary" type="button" onClick={(e) => add(p.id, { from: e.currentTarget.closest('.slot')?.querySelector('.item__front') })}>{TEXT.product.add}</button>
            <button className="btn btn--ghost" type="button" onClick={() => { onClose(); openProduct(p.id); }}>{TEXT.catalog.more}</button>
          </div>
        </div>
      )}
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

/** Endirimli məhsullar rəf divarında (karusel). Məhsula basanda yanında yer açılır və məlumat orada görünür; siçanla tutub arabaya da sürüşdürmək olar (bax: DragToCart) */
export function Catalog() {
  const { ref, edge, go, update } = useCarousel();
  const [openId, setOpenId] = useState<string | null>(null);
  /** rəfin işıq açarı: bütün LED zolaqlar birdən yanır/sönür */
  const [lit, setLit] = useState(false);

  // açılan xana tam görünsün deyə, yer açılma bitəndən sonra karusel ora sürüşür
  useEffect(() => {
    if (!openId) return;
    const t = window.setTimeout(() => {
      const list = ref.current;
      const el = list?.querySelector<HTMLElement>(`.slot[data-id="${openId}"]`);
      if (!list || !el) return;
      // xananın başlanğıcına sürüşür (snap nöqtəsi): məhsul və yanındakı məlumat tam görünür
      list.scrollTo({ left: list.scrollLeft + el.getBoundingClientRect().left - list.getBoundingClientRect().left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }, 580);
    return () => window.clearTimeout(t);
  }, [openId, ref]);

  useEffect(() => {
    if (!openId) return;
    const close = () => setOpenId(null);
    const down = (e: PointerEvent) => { if (!(e.target as Element).closest('.slot.is-open')) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [openId]);

  return (
    <Section id="katalog" titleId="catalogTitle" eyebrow={TEXT.catalog.eyebrow} title={TEXT.catalog.title} lead={TEXT.catalog.lead}>
      <div className={`shelf carousel${openId ? ' has-open' : ''}${lit ? ' is-lit' : ''}`}>
        <button className="shelf__switch" type="button" aria-pressed={lit} aria-label={lit ? 'Rəfin işıqlarını söndür' : 'Rəfin işıqlarını yandır'}
          title={lit ? 'İşıqları söndür' : 'İşıqları yandır'} onClick={() => setLit((v) => !v)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path className="shelf__bulb" d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z" />
          </svg>
        </button>
        <button className="carousel__arrow carousel__arrow--prev" type="button" aria-label="Əvvəlki məhsullar" disabled={edge.start} onClick={() => go(-1)}>‹</button>
        <ul className="shelf__grid" id="shelfGrid" ref={ref} onScroll={update}>
          {DISCOUNTED.map((x, i) => (
            <Slot key={x.id} p={x} index={Math.min(i, 6)} open={openId === x.id} onToggle={() => setOpenId(openId === x.id ? null : x.id)} onClose={() => setOpenId(null)} />
          ))}
        </ul>
        <button className="carousel__arrow carousel__arrow--next" type="button" aria-label="Növbəti məhsullar" disabled={edge.end} onClick={() => go(1)}>›</button>
      </div>
    </Section>
  );
}
