'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useUI } from '@/components/providers/UIProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { CATEGORIES, CATEGORY_BY_ID } from '@/data/categories';
import { PRODUCTS } from '@/data/products';
import { TEXT } from '@/data/text';
import { categoryHref, subsOf } from '@/lib/catalog';
import { money } from '@/lib/format';
import type { CategoryId } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

/** Mobil/toxunuşlu cihazda ilk klik seçir, ikinci klik səhifəyə keçir; siçanda hover seçir, klik keçir */
const touchLike = () => window.matchMedia('(hover: none)').matches || window.innerWidth < 900;

/** "Məhsullar" mega menyusu: kateqoriya → alt kateqoriya → məhsullar (3 səviyyə) */
export function MegaMenu({ open, onClose, buttonRef }: Props) {
  const router = useRouter();
  const { openProduct } = useUI();
  const panelRef = useRef<HTMLDivElement>(null);
  const [cat, setCat] = useState<CategoryId>(CATEGORIES[0].id);
  const [subSlug, setSubSlug] = useState<string>(() => subsOf(CATEGORIES[0].id)[0].slug);

  const subs = subsOf(cat);
  const sub = subs.find((s) => s.slug === subSlug) ?? subs[0];
  const category = CATEGORY_BY_ID[cat];
  const leaf = PRODUCTS.filter((p) => p.cat === cat && p.sub === sub.name);

  // Kənara klik bağlayır
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) onClose();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, onClose, buttonRef]);

  const selectCat = (id: CategoryId) => { setCat(id); setSubSlug(subsOf(id)[0].slug); };
  const go = (id: CategoryId, slug?: string) => { onClose(); router.push(categoryHref(id, slug)); };
  const focusLater = (sel: string) => requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>(sel)?.focus());

  const onKeyDown = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    const col = t.dataset.col;
    if (!col) return;
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>(`[data-col="${col}"]`) ?? [])];
    const i = items.indexOf(t);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
      next.focus();
      if (col === 'cat') selectCat(next.dataset.id as CategoryId);
      if (col === 'sub') setSubSlug(next.dataset.id as string);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusLater(`[data-col="${col === 'cat' ? 'sub' : 'prod'}"]`);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusLater(col === 'sub' ? `[data-col="cat"][data-id="${cat}"]` : `[data-col="sub"][data-id="${sub.slug}"]`);
    }
  };

  return (
    <div className="mega" id="megaMenu" role="region" aria-label={TEXT.mega.label} hidden={!open} data-open={open} ref={panelRef} onKeyDown={onKeyDown}>
      <div className="container mega__grid">
        <div className="mega__col mega__col--cats">
          <ul className="mega__list">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <button
                  className="mega__item"
                  type="button"
                  data-col="cat"
                  data-id={c.id}
                  aria-current={c.id === cat}
                  onMouseEnter={() => { if (!touchLike()) selectCat(c.id); }}
                  onClick={() => {
                    if (touchLike()) { selectCat(c.id); focusLater(`[data-col="cat"][data-id="${c.id}"]`); } else go(c.id);
                  }}
                >
                  <span>{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mega__col">
          <h2 className="mega__title">{category.name}</h2>
          <button className="mega__all" type="button" onClick={() => go(cat)}>{TEXT.mega.allIn(category.name)} →</button>
          <ul className="mega__list">
            {subs.map((s) => (
              <li key={s.slug}>
                <button
                  className="mega__item"
                  type="button"
                  data-col="sub"
                  data-id={s.slug}
                  aria-current={s.slug === sub.slug}
                  onMouseEnter={() => { if (!touchLike()) setSubSlug(s.slug); }}
                  onClick={() => {
                    if (touchLike()) { setSubSlug(s.slug); focusLater(`[data-col="sub"][data-id="${s.slug}"]`); } else go(cat, s.slug);
                  }}
                >
                  <span>{s.name}</span>
                  <small>{TEXT.mega.count(s.count)}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mega__col">
          <button className="mega__all" type="button" onClick={() => go(cat, sub.slug)}>{TEXT.mega.allSub(sub.name)} →</button>
          <ul className="mega__list">
            {leaf.map((p) => (
              <li key={p.id}>
                <button className="mega__item mega__item--leaf" type="button" data-col="prod" data-id={p.id} onClick={() => { onClose(); openProduct(p.id); }}>
                  <span className="emoji" aria-hidden="true"><ProductImage product={p} size={80} /></span>
                  <span>{p.name} <small>{p.size}</small></span>
                  <span className="mega__price">{money(p.price)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
