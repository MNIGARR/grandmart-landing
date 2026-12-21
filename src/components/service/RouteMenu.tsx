'use client';

import { useEffect, useId, useRef, useState } from 'react';

interface Props {
  /** Filialın axtarış mətni (ad + ünvan); hər iki xəritə xidməti ona görə marşrut qurur */
  place: string;
  label: string;
  /** Verilsə menyunun başında "Bu xəritədə" bəndi olur: marşrut səhifədəki xəritədə çəkilir */
  onMap?: () => void;
  mapLabel?: string;
}

/** Yol tarifi düyməsi: basanda seçim açılır – marşrut bu xəritədə çəkilir və ya Waze / Google Maps yeni pəncərədə açılır. */
export function RouteMenu({ place, label, onMap, mapLabel }: Props) {
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const q = encodeURIComponent(place);
  const apps = [
    { name: 'Waze', href: `https://waze.com/ul?q=${q}&navigate=yes` },
    { name: 'Google Maps', href: `https://www.google.com/maps/dir/?api=1&destination=${q}` }
  ];

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  return (
    <div
      className={`svc__routes${open ? ' is-open' : ''}`}
      ref={rootRef}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); (rootRef.current?.querySelector('button') as HTMLElement | null)?.focus(); } }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false); }}
    >
      <button type="button" className="svc__route" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen((v) => !v)}>
        {label}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <ul className="svc__routes-list" id={menuId} role="menu" hidden={!open}>
        {onMap ? (
          <li role="none">
            <button type="button" role="menuitem" onClick={() => { setOpen(false); onMap(); }}>
              {mapLabel} <span aria-hidden="true">↓</span>
            </button>
          </li>
        ) : null}
        {apps.map((a) => (
          <li key={a.name} role="none">
            <a role="menuitem" href={a.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>
              {a.name} <span aria-hidden="true">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
