/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { FLYER_BRANDS } from '@/data/flyer';
import { useFlyerState } from '@/lib/flyer/store';
import { Ic } from '../icons';

function Box({ on, color }: { on: boolean; color: string }) {
  return <span className="ra-check" style={on ? { background: color, boxShadow: 'none' } : undefined}>{on && <Ic name="check" size={13} strokeWidth={3} />}</span>;
}

/** Filial seçimi: hamısı / heç biri / brend üzrə / tək-tək */
export function BranchPicker({ value, onChange }: { value: readonly string[]; onChange: (ids: string[]) => void }) {
  const { branches } = useFlyerState();
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div>
      <div className="ra-pick__top">
        <button type="button" className="ra-mini" onClick={() => onChange(branches.map((b) => b.id))}>Hamısı ({branches.length})</button>
        <button type="button" className="ra-mini" onClick={() => onChange([])}>Heç biri</button>
      </div>
      <div className="ra-pick">
        {FLYER_BRANDS.map((brand) => {
          const own = branches.filter((b) => b.brandId === brand.id);
          const ids = own.map((b) => b.id);
          const all = ids.length > 0 && ids.every((id) => value.includes(id));
          return (
            <div key={brand.id} className="ra-pick__brand">
              <button
                type="button"
                className="ra-pick__head"
                aria-pressed={all}
                onClick={() => onChange(all ? value.filter((x) => !ids.includes(x)) : [...new Set([...value, ...ids])])}
              >
                <img src={brand.logo} alt="" />
                <b>{brand.name}</b>
                <Box on={all} color={brand.theme.primary} />
              </button>
              <div className="ra-pick__list">
                {own.map((b) => (
                  <button key={b.id} type="button" onClick={() => toggle(b.id)} aria-pressed={value.includes(b.id)}>
                    <Box on={value.includes(b.id)} color={brand.theme.primary} />
                    <span>{b.name}</span>
                    <small>{b.city}</small>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
