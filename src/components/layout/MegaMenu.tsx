'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { CATEGORIES, CATEGORY_BY_ID } from '@/data/categories';
import { TEXT } from '@/data/text';
import { categoryHref, subsOf } from '@/lib/catalog';
import type { CategoryId } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

/** Toxunuşlu cihazda kateqoriyaya klik alt kateqoriyaları açır; siçanda hover açır, klik səhifəyə keçir */
const touchLike = () => window.matchMedia('(hover: none)').matches || window.innerWidth < 900;

/** "Məhsullar" mega menyusu: kateqoriya → alt kateqoriya (2 səviyyə) */
export function MegaMenu({ open, onClose, buttonRef }: Props) {
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const [cat, setCat] = useState<CategoryId>(CATEGORIES[0].id);
  const [subSlug, setSubSlug] = useState<string>(() => subsOf(CATEGORIES[0].id)[0].slug);

  const subs = subsOf(cat);
  const sub = subs.find((s) => s.slug === subSlug) ?? subs[0];
  const category = CATEGORY_BY_ID[cat];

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
    } else if (e.key === 'ArrowRight' && col === 'cat') {
      e.preventDefault();
      focusLater('[data-col="sub"]');
    } else if (e.key === 'ArrowLeft' && col === 'sub') {
      e.preventDefault();
      focusLater(`[data-col="cat"][data-id="${cat}"]`);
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
                    // toxunuşda: birinci toxunuş alt kateqoriyaları açır, seçilmişə ikinci toxunuş bütün kateqoriyanı
                    if (touchLike() && c.id !== cat) { selectCat(c.id); focusLater(`[data-col="cat"][data-id="${c.id}"]`); } else go(c.id);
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
                  onClick={() => go(cat, s.slug)}
                >
                  <span>{s.name}</span>
                  <small>{TEXT.mega.count(s.count)}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>

      </div>
    </div>
  );
}
