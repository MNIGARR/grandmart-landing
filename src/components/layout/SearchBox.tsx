'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useUI } from '@/components/providers/UIProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { CATEGORIES, CATEGORY_BY_ID } from '@/data/categories';
import { PRODUCTS } from '@/data/products';
import { TEXT } from '@/data/text';
import { categoryHref } from '@/lib/catalog';
import { money, normalize } from '@/lib/format';
import type { CategoryId, Product } from '@/types';

type Option = { kind: 'cat'; id: CategoryId; key: string } | { kind: 'prod'; product: Product; key: string };

/** Axtarılan hissəni <mark> ilə vurğulayır (diakritik fərqləri nəzərə almadan) */
function highlight(text: string, q: string): ReactNode {
  const i = normalize(text).indexOf(q);
  if (!q || i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export function SearchBox({ style }: { style?: CSSProperties }) {
  const router = useRouter();
  const { openProduct } = useUI();
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const q = normalize(value.trim());

  const { cats, prods, options } = useMemo(() => {
    if (!q) return { cats: [], prods: [], options: [] as Option[] };
    const cats = CATEGORIES.filter((c) => normalize(c.name).includes(q));
    const prods = PRODUCTS.filter((p) => normalize(`${p.name} ${p.size} ${CATEGORY_BY_ID[p.cat].name}`).includes(q))
      .sort((a, b) => normalize(a.name).indexOf(q) - normalize(b.name).indexOf(q));
    const options: Option[] = [
      ...cats.map((c): Option => ({ kind: 'cat', id: c.id, key: `c-${c.id}` })),
      ...prods.map((p): Option => ({ kind: 'prod', product: p, key: `p-${p.id}` }))
    ];
    return { cats, prods, options };
  }, [q]);

  // Kənara klikləyəndə bağlanır
  useEffect(() => {
    const onDown = (e: PointerEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  const choose = (opt: Option | undefined) => {
    if (!opt) return;
    setOpen(false);
    if (opt.kind === 'prod') {
      inputRef.current?.blur();
      openProduct(opt.product.id);
    } else {
      setValue('');
      router.push(categoryHref(opt.id));
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      if (options.length) setActive((a) => (a + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (options.length) setActive((a) => (a - 1 + options.length) % options.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(options[active] ?? options[0]);
    } else if (e.key === 'Escape') {
      if (open) { e.stopPropagation(); setOpen(false); } else setValue('');
    }
  };

  const showPanel = open && q.length > 0;
  const activeId = active >= 0 && options[active] ? `${listId}-${options[active].key}` : undefined;
  const optionProps = (opt: Option) => {
    const idx = options.indexOf(opt);
    return {
      id: `${listId}-${opt.key}`,
      role: 'option' as const,
      className: 'search__opt',
      'aria-selected': idx === active,
      onMouseMove: () => setActive(idx),
      onMouseDown: (e: React.MouseEvent) => e.preventDefault(), // fokus inputda qalsın
      onClick: () => choose(opt)
    };
  };

  return (
    <div className="search intro-fade" role="search" style={style} ref={rootRef}>
      <div className="search__field">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <label className="sr-only" htmlFor={`${listId}-input`}>{TEXT.search.label}</label>
        <input
          ref={inputRef}
          id={`${listId}-input`}
          type="search"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-activedescendant={activeId}
          placeholder={TEXT.search.placeholder}
          value={value}
          onChange={(e) => { setValue(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
      </div>
      <div className="search__results" id={listId} role="listbox" aria-label={TEXT.search.resultsLabel} hidden={!showPanel}>
        {showPanel && !options.length && <div className="search__empty" role="presentation">{TEXT.search.empty(value.trim())}</div>}
        {cats.length > 0 && <div className="search__group" role="presentation">{TEXT.search.categories}</div>}
        {options.filter((o) => o.kind === 'cat').map((o) => {
          const c = CATEGORY_BY_ID[o.kind === 'cat' ? o.id : ''];
          return (
            <div key={o.key} {...optionProps(o)}>
              <span className="emoji" aria-hidden="true">{c.icon}</span>
              <span className="search__opt-main">
                <b>{highlight(c.name, q)}</b>
                <small>{PRODUCTS.filter((p) => p.cat === c.id).length} məhsul</small>
              </span>
            </div>
          );
        })}
        {prods.length > 0 && <div className="search__group" role="presentation">{TEXT.search.products}</div>}
        {options.filter((o) => o.kind === 'prod').map((o) => {
          if (o.kind !== 'prod') return null;
          const p = o.product;
          return (
            <div key={o.key} {...optionProps(o)}>
              <span className="emoji" aria-hidden="true"><ProductImage product={p} size={80} /></span>
              <span className="search__opt-main">
                <b>{highlight(p.name, q)}</b>
                <small>{CATEGORY_BY_ID[p.cat].name} · {p.size}</small>
              </span>
              <span className="search__opt-price">{money(p.price)}</span>
            </div>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">{showPanel ? TEXT.search.count(options.length) : ''}</p>
    </div>
  );
}
