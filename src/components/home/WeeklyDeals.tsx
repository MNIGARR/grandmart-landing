'use client';

import { useEffect, useState } from 'react';
import { useUI } from '@/components/providers/UIProvider';
import { ProductImage } from '@/components/ui/ProductImage';
import { PRODUCTS } from '@/data/products';
import { TEXT } from '@/data/text';
import { useActions } from '@/hooks/useActions';
import { useCartActions } from '@/hooks/useCartActions';
import { discountPct, money } from '@/lib/format';
import { weekEnd } from '@/lib/week';

const pad = (n: number) => String(n).padStart(2, '0');
const TOP = PRODUCTS.filter((p) => p.old).sort((a, b) => discountPct(b) - discountPct(a)).slice(0, 4);

/** Həftə bitənədək qalan vaxt: gün / saat / dəq / san */
function useCountdown() {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMs(Math.max(0, weekEnd().getTime() - Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  if (ms === null) return null;
  const s = Math.floor(ms / 1000);
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function WeeklyDeals() {
  const t = useCountdown();
  const { run } = useActions();
  const { openProduct } = useUI();
  const { add } = useCartActions();

  return (
    <div className="deals">
      <div>
        <h3>{TEXT.deals.boxTitle}</h3>
        <p className="deals__lead">{TEXT.deals.boxLead}</p>
        <div className="countdown" role="timer" aria-atomic="true" aria-label={t ? TEXT.deals.timerLabel(t.d, t.h, t.m) : undefined}>
          <div className="countdown__cell"><b>{t ? t.d : 0}</b><span>{TEXT.deals.days}</span></div>
          <div className="countdown__cell"><b>{t ? pad(t.h) : '00'}</b><span>{TEXT.deals.hours}</span></div>
          <div className="countdown__cell"><b>{t ? pad(t.m) : '00'}</b><span>{TEXT.deals.minutes}</span></div>
          <div className="countdown__cell"><b>{t ? pad(t.s) : '00'}</b><span>{TEXT.deals.seconds}</span></div>
        </div>
        <button className="btn btn--dark" type="button" onClick={() => run('sale')}>{TEXT.deals.cta}</button>
      </div>
      <div className="deal-grid">
        {TOP.map((p) => (
          <div
            key={p.id}
            className="deal"
            role="button"
            tabIndex={0}
            aria-label={`${p.name}, ${money(p.price)}, ${discountPct(p)}% endirim`}
            onClick={() => openProduct(p.id)}
            onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); openProduct(p.id); } }}
          >
            <span className="stamp" aria-hidden="true">−{discountPct(p)}%</span>
            <span className="emoji" aria-hidden="true"><ProductImage product={p} size={112} /></span>
            <span className="deal__name">{p.name} <small className="deal__size">{p.size}</small></span>
            <span className="deal__price"><b>{money(p.price)}</b><s>{money(p.old ?? 0)}</s></span>
            <button
              className="tag__btn tag__btn--add deal__add"
              type="button"
              aria-label={TEXT.catalog.addTo(p.name)}
              onClick={(e) => { e.stopPropagation(); add(p.id, { from: e.currentTarget.closest('.deal')?.querySelector('.emoji') }); }}
            >+</button>
          </div>
        ))}
      </div>
    </div>
  );
}
