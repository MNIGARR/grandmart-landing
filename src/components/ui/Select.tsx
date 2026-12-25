'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type Ref } from 'react';

interface SelectOption { value: string; label: string }

interface Props {
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  /** value boş olanda göstərilən yazı */
  placeholder?: string;
  /** düymədə seçilmiş variantın adı əvəzinə göstərilən qısa yazı (siyahıda tam ad qalır) */
  buttonLabel?: string;
  ref?: Ref<HTMLButtonElement>;
  id?: string;
  className?: string;
  onBlur?: () => void;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-required'?: boolean;
  'aria-describedby'?: string;
}

/**
 * Saytın vahid açılan siyahısı. Brauzerin öz <select> siyahısı hər brauzerdə fərqli göründüyü üçün
 * düymə + listbox kimi qurulub; klaviatura: oxlar, Home/End, Enter/boşluq, Esc.
 */
export function Select({ value, options, onChange, placeholder, buttonLabel, className = '', onBlur, ...rest }: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = options.findIndex((o) => o.value === value);

  const show = () => { setActive(Math.max(0, selected)); setOpen(true); };
  const pick = (i: number) => { onChange(options[i].value); setOpen(false); };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, listId]);

  const onKeyDown = (e: KeyboardEvent) => {
    const last = options.length - 1;
    const move: Record<string, number> = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last };
    if (e.key in move) {
      e.preventDefault();
      if (open) setActive(move[e.key]); else show();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (open) pick(active); else show();
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div className={`sel${open ? ' is-open' : ''} ${className}`.trim()} ref={rootRef}>
      <button
        {...rest}
        type="button"
        className="sel__btn"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => { setOpen(false); onBlur?.(); }}
      >
        <span className={selected < 0 ? 'sel__placeholder' : undefined}>{selected < 0 ? placeholder : (buttonLabel ?? options[selected].label)}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {/* fokus düymədə qalır, ona görə siyahıya basanda blur olmur */}
      <ul className="sel__list" id={listId} role="listbox" hidden={!open} onPointerDown={(e) => e.preventDefault()}>
        {options.map((o, i) => (
          <li
            key={o.value}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === selected}
            className={i === active ? 'is-active' : undefined}
            onPointerMove={() => setActive(i)}
            onClick={(e) => { e.preventDefault(); pick(i); }}
          >
            {o.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
