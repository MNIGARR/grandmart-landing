'use client';

import type { CSSProperties } from 'react';
import { TEXT } from '@/data/text';
import { money } from '@/lib/format';

interface Props {
  min: number;
  max: number;
  value: [number, number];
  onChange: (v: [number, number]) => void;
}

/** Yazıb bitirəndə (blur / Enter) tətbiq olunan ədəd xanası – yazma zamanı dəyər tullanmır */
function NumberField({ value, min, max, label, onCommit }: { value: number; min: number; max: number; label: string; onCommit: (v: number) => void }) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <input
        key={value}
        type="number" inputMode="decimal" step={1} min={min} max={max} defaultValue={value}
        onBlur={(e) => onCommit(Number(e.target.value))}
        onKeyDown={(e) => { if (e.key === 'Enter') onCommit(Number(e.currentTarget.value)); }}
      />
      <i>₼</i>
    </label>
  );
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** İki sürüşdürücülü qiymət aralığı + dəqiq dəyər üçün iki ədəd xanası */
export function PriceRange({ min, max, value, onChange }: Props) {
  const [lo, hi] = value;
  const span = Math.max(1, max - min);

  /** Əlavə dəyər tərəfdən verilirsə digər tərəfi itələmir – aralıq tərsinə çevrilməsin */
  const set = (a: number, b: number, from: 'lo' | 'hi') => {
    let x = Number.isNaN(a) ? min : clamp(a, min, max);
    let y = Number.isNaN(b) ? max : clamp(b, min, max);
    if (x > y) { if (from === 'lo') x = y; else y = x; }
    onChange([x, y]);
  };

  const style = { '--lo': `${((lo - min) / span) * 100}%`, '--hi': `${((hi - min) / span) * 100}%` } as CSSProperties;

  return (
    <>
      <div className="dual" style={style}>
        <div className="dual__track"><div className="dual__fill" /></div>
        <input type="range" min={min} max={max} step={1} value={lo} aria-label={TEXT.listing.priceMin} aria-valuetext={money(lo)} onChange={(e) => set(Number(e.target.value), hi, 'lo')} />
        <input type="range" min={min} max={max} step={1} value={hi} aria-label={TEXT.listing.priceMax} aria-valuetext={money(hi)} onChange={(e) => set(lo, Number(e.target.value), 'hi')} />
      </div>
      <div className="pinputs">
        <NumberField value={lo} min={min} max={max} label={TEXT.listing.priceMin} onCommit={(v) => set(v, hi, 'lo')} />
        <NumberField value={hi} min={min} max={max} label={TEXT.listing.priceMax} onCommit={(v) => set(lo, v, 'hi')} />
      </div>
    </>
  );
}
