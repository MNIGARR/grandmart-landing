'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { CATEGORIES, CATEGORY_BY_ID } from '@/data/categories';
import { TEXT } from '@/data/text';
import { categoryHref, subsOf, type SubCategory } from '@/lib/catalog';
import type { CategoryId } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  buttonRef: RefObject<HTMLButtonElement | null>;
}

/** Toxunuşlu cihazda kateqoriyaya klik alt kateqoriyaları açır; siçanda hover açır, klik səhifəyə keçir */
const touchLike = () => window.matchMedia('(hover: none)').matches || window.innerWidth < 900;

/** "Məhsullar" mega menyusu: kateqoriyalar solda, alt səviyyələr yanbayan sütunlarda */
export function MegaMenu({ open, onClose, buttonRef }: Props) {
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);
  const [cat, setCat] = useState<CategoryId>(CATEGORIES[0].id);
  /** üzərinə gəlinən düyünlərin slug-ları; açılanda heç bir alt bölmə seçili olmur */
  const [trail, setTrail] = useState<string[]>([]);
  const category = CATEGORY_BY_ID[cat];

  // menyu bağlananda alt seçimlər sıfırlanır
  /** Telefon görünüşü: addım-addım açılan yol – [kateqoriya, alt slug, ...]; boş – kateqoriyalar siyahısı */
  const [mPath, setMPath] = useState<string[]>([]);
  const [mDir, setMDir] = useState<'fwd' | 'back'>('fwd');

  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) { setTrail([]); setMPath([]); }
  }

  // telefon görünüşünün cari səviyyəsi
  const mCat = mPath[0] as CategoryId | undefined;
  const mChain: SubCategory[] = [];
  let mNodes: SubCategory[] = mCat ? subsOf(mCat) : [];
  for (const slug of mPath.slice(1)) {
    const n = mNodes.find((x) => x.slug === slug);
    if (!n) break;
    mChain.push(n);
    mNodes = n.children;
  }
  const mCurrent = mChain[mChain.length - 1];
  const mTitle = mCurrent?.name ?? (mCat ? CATEGORY_BY_ID[mCat].name : TEXT.mega.button);
  const mParent = mChain.length > 1 ? mChain[mChain.length - 2].name : mChain.length === 1 && mCat ? CATEGORY_BY_ID[mCat].name : TEXT.mega.button;
  const mForward = (step: string) => { setMDir('fwd'); setMPath([...mPath, step]); panelRef.current?.scrollTo({ top: 0 }); };
  const mBack = () => { setMDir('back'); setMPath(mPath.slice(0, -1)); panelRef.current?.scrollTo({ top: 0 }); };
  const catCount = (id: CategoryId) => subsOf(id).reduce((s, n) => s + n.count, 0);

  const columns: { nodes: SubCategory[]; active?: SubCategory }[] = [];
  for (let nodes = subsOf(cat), depth = 0; nodes.length; depth += 1) {
    const active: SubCategory | undefined = nodes.find((n) => n.slug === trail[depth]);
    columns.push({ nodes, active });
    nodes = active?.children ?? [];
  }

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

  const selectCat = (id: CategoryId) => { setCat(id); setTrail([]); };
  const selectSub = (depth: number, node: SubCategory) => setTrail([...trail.slice(0, depth), node.slug]);
  const go = (id: CategoryId, slug?: string) => { onClose(); router.push(categoryHref(id, slug)); };
  const focusLater = (sel: string) => requestAnimationFrame(() => panelRef.current?.querySelector<HTMLElement>(sel)?.focus());

  const onKeyDown = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.dataset.col === undefined) return;
    const col = Number(t.dataset.col); // 0 – kateqoriyalar, 1+ – alt səviyyələr
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>(`[data-col="${col}"]`) ?? [])];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = items[(items.indexOf(t) + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
      next.focus();
      if (col === 0) selectCat(next.dataset.id as CategoryId);
      else {
        const node = columns[col - 1].nodes.find((n) => n.slug === next.dataset.id);
        if (node) selectSub(col - 1, node);
      }
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      const first = columns[col]?.nodes[0];
      if (!first) return;
      selectSub(col, first);
      focusLater(`[data-col="${col + 1}"][data-id="${first.slug}"]`);
    } else if (e.key === 'ArrowLeft' && col > 0) {
      e.preventDefault();
      focusLater(`[data-col="${col - 1}"][aria-current="true"]`);
    }
  };

  return (
    <div className="mega" id="megaMenu" role="region" aria-label={TEXT.mega.label} hidden={!open} data-open={open} ref={panelRef} onKeyDown={onKeyDown}>
      {/* Telefon: bir səviyyə bir ekranda, geri düyməsi ilə */}
      <div className="mnav">
        <div className="mnav__head">
          {mPath.length > 0 && (
            <button type="button" className="mnav__back" onClick={mBack}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
              <span>{mParent}</span>
            </button>
          )}
          <h2 className="mnav__title">{mTitle}</h2>
        </div>
        <div className="mnav__body" key={mPath.join('/')} data-dir={mDir}>
          {mCat && (
            <button type="button" className="mnav__all" onClick={() => go(mCat, mCurrent?.slug)}>
              <span>{TEXT.mega.all}</span>
              <small>{TEXT.mega.count(mCurrent?.count ?? catCount(mCat))}</small>
            </button>
          )}
          <ul className="mnav__list">
            {mCat
              ? mNodes.map((n) => (
                <li key={n.slug}>
                  <button type="button" className="mnav__item" onClick={() => (n.children.length ? mForward(n.slug) : go(mCat, n.slug))}>
                    <span className="mnav__name">{n.name}</span>
                    {n.count > 0 && <span className="mnav__count">{n.count}</span>}
                    {n.children.length > 0 && <svg className="mnav__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>}
                  </button>
                </li>
              ))
              : CATEGORIES.map((c) => (
                <li key={c.id}>
                  <button type="button" className="mnav__item" onClick={() => mForward(c.id)}>
                    <span className="mnav__name">{c.name}</span>
                    <svg className="mnav__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      </div>

      <div className="container mega__grid">
        <div className="mega__col mega__col--cats">
          <ul className="mega__list">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <button
                  className="mega__item"
                  type="button"
                  data-col="0"
                  data-id={c.id}
                  aria-current={c.id === cat}
                  onMouseEnter={() => { if (!touchLike()) selectCat(c.id); }}
                  onClick={() => {
                    // toxunuşda: birinci toxunuş alt kateqoriyaları açır, seçilmişə ikinci toxunuş bütün kateqoriyanı
                    if (touchLike() && c.id !== cat) selectCat(c.id); else go(c.id);
                  }}
                >
                  <span>{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mega__panel">
          <h2 className="mega__title">{category.name}</h2>
          <div className="mega__levels">
            {columns.map(({ nodes, active }, depth) => (
              <ul className="mega__col mega__list" key={depth}>
                {nodes.map((n) => (
                  <li key={n.slug}>
                    <button
                      className={`mega__item${n.children.length ? '' : ' mega__item--leaf'}`}
                      type="button"
                      data-col={depth + 1}
                      data-id={n.slug}
                      aria-current={n.slug === active?.slug}
                      onMouseEnter={() => { if (!touchLike()) selectSub(depth, n); }}
                      onClick={() => {
                        if (touchLike() && n.children.length && n.slug !== active?.slug) selectSub(depth, n); else go(cat, n.slug);
                      }}
                    >
                      <span>{n.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
