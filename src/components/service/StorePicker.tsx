'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { SERVICE, STORE_BRANDS, STORE_BRAND_ORDER, type StoreBrandId } from '@/data/service';

const C = SERVICE.contact;
/** Marketlər sırası ilə, hər birinin altında öz filiallarının sırası (C.network-dəki yeri) */
const GROUPS = STORE_BRAND_ORDER
  .map((brand) => ({ brand, stores: C.network.flatMap((s, i) => (s.brand === brand ? [i] : [])) }))
  .filter((g) => g.stores.length > 0);

type Row = { key: string; kind: 'all' } | { key: string; kind: 'brand'; brand: StoreBrandId } | { key: string; kind: 'store'; brand: StoreBrandId; index: number };

const CHEVRON = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;

/** Marketin nişanı: rəngli nişan ağ dairədə, ağ nişan brendin rəngində */
function BrandIcon({ brand }: { brand: StoreBrandId }) {
  const { mark, color } = STORE_BRANDS[brand];
  return <span className={`stp__icon${mark.plate ? '' : ' is-on-color'}`} style={{ backgroundImage: `url(${mark.src})`, '--b': color } as CSSProperties} aria-hidden="true" />;
}

interface Props {
  /** Seçilmiş filialın C.network-dəki yeri; null – bütün marketlər */
  value: number | null;
  onChange: (index: number | null) => void;
  label: string;
}

/**
 * Filial seçimi iki pillədə: əvvəl market (Megastore, Grandmart, Bolmart, Novas Home), basanda altında onun filialları açılır.
 * Görünüşü saytın vahid açılan siyahısı ilədir (.sel), quruluşu ağacdır (role="tree"); fokus düymədə qalır.
 * Klaviatura: yuxarı/aşağı oxlar, sağ ox marketi açır, sol ox bağlayır və ya marketə qaytarır, Enter/boşluq seçir, Esc bağlayır.
 */
export function StorePicker({ value, onChange, label }: Props) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  /** açıq market: eyni anda biri açılır, siyahı qısa qalır */
  const [expanded, setExpanded] = useState<StoreBrandId | null>(null);
  const [active, setActive] = useState('all');
  const current = value === null ? null : C.network[value];

  const rows: Row[] = [
    { key: 'all', kind: 'all' },
    ...GROUPS.flatMap(({ brand, stores }): Row[] => [
      { key: `b-${brand}`, kind: 'brand', brand },
      ...(expanded === brand ? stores.map((index): Row => ({ key: `s-${index}`, kind: 'store', brand, index })) : [])
    ])
  ];
  const rowId = (key: string) => `${id}-${key}`;

  // açılanda seçilmiş filialın marketi açıq olur və filial vurğulanır
  const show = () => {
    setExpanded(current?.brand ?? null);
    setActive(value === null ? 'all' : `s-${value}`);
    setOpen(true);
  };
  const pick = (index: number | null) => { onChange(index); setOpen(false); };
  const toggle = (brand: StoreBrandId) => { setExpanded((e) => (e === brand ? null : brand)); setActive(`b-${brand}`); };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, expanded, id]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    const at = Math.max(0, rows.findIndex((r) => r.key === active));
    const row = rows[at];
    switch (e.key) {
      case 'ArrowDown': setActive(rows[Math.min(rows.length - 1, at + 1)].key); break;
      case 'ArrowUp': setActive(rows[Math.max(0, at - 1)].key); break;
      case 'Home': setActive(rows[0].key); break;
      case 'End': setActive(rows[rows.length - 1].key); break;
      case 'ArrowRight':
        if (row.kind !== 'brand') return;
        if (expanded !== row.brand) setExpanded(row.brand);
        else setActive(rows[at + 1].key);
        break;
      case 'ArrowLeft':
        if (row.kind === 'store') setActive(`b-${row.brand}`);
        else if (row.kind === 'brand' && expanded === row.brand) setExpanded(null);
        else return;
        break;
      case 'Enter':
      case ' ':
        if (row.kind === 'all') pick(null);
        else if (row.kind === 'brand') toggle(row.brand);
        else pick(row.index);
        break;
      case 'Escape':
        e.stopPropagation();
        setOpen(false);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  const rowClass = (key: string, extra: string) => `stp__row ${extra}${key === active ? ' is-active' : ''}`;

  return (
    <div className={`sel stp${open ? ' is-open' : ''}`} ref={rootRef}>
      <button
        type="button"
        className="sel__btn"
        role="combobox"
        aria-haspopup="tree"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? rowId(active) : undefined}
        aria-label={label}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span className="stp__value">
          {current ? <BrandIcon brand={current.brand} /> : null}
          <span>{current ? `${STORE_BRANDS[current.brand].name} | ${current.name}` : C.allLabel}</span>
        </span>
        {CHEVRON}
      </button>
      {/* fokus düymədə qalır, ona görə siyahıya basanda blur olmur */}
      <ul className="stp__list" id={id} role="tree" aria-label={label} hidden={!open} onPointerDown={(e) => e.preventDefault()}>
        <li id={rowId('all')} role="treeitem" aria-selected={value === null} className={rowClass('all', 'stp__row--all')} onPointerMove={() => setActive('all')} onClick={() => pick(null)}>
          <span>{C.allLabel}</span>
          <small>{C.network.length}</small>
        </li>
        {GROUPS.map(({ brand, stores }) => {
          const on = expanded === brand;
          const b = STORE_BRANDS[brand];
          const key = `b-${brand}`;
          return (
            <li key={brand} id={rowId(key)} role="treeitem" aria-expanded={on} aria-selected={false} aria-label={`${b.name}, ${stores.length}`} className="stp__brand" style={{ '--b': b.color } as CSSProperties}>
              <div className={rowClass(key, 'stp__row--brand')} onPointerMove={() => setActive(key)} onClick={() => toggle(brand)}>
                <BrandIcon brand={brand} />
                <span>{b.name}</span>
                <small>{stores.length}</small>
                {CHEVRON}
              </div>
              {on ? (
                <ul role="group">
                  {stores.map((index) => {
                    const s = C.network[index];
                    const k = `s-${index}`;
                    return (
                      <li key={index} id={rowId(k)} role="treeitem" aria-selected={index === value} className={rowClass(k, 'stp__row--store')} onPointerMove={() => setActive(k)} onClick={() => pick(index)}>
                        <span>{s.name}</span>
                        {s.open24 ? <em>{C.open24}</em> : null}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
