/* eslint-disable @next/next/no-img-element -- şəkillər kiçik webp/png-dir və ya data:/blob: ünvanıdır, optimizasiya lazım deyil */
'use client';

import { useEffect, useRef, useState } from 'react';
import type { FlyerBrand } from '@/data/flyer';

const INK = '#101828';
const TAG = 'M100 46 L150 90 L150 238 Q150 250 138 250 L62 250 Q50 250 50 238 L50 90 Z';
const SPARKS: [number, number][] = [[-110, -40], [96, -70], [104, 70], [-96, 96]];

/** Səhifə ilk dəfə açılanda: ipdən yellənib düşən "%" qiymət etiketi, parıltılar və brend adı */
export function Splash({ brand, onDone }: { brand: FlyerBrand; onDone: () => void }) {
  const t = brand.theme;
  const [leaving, setLeaving] = useState(false);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  useEffect(() => {
    const a = setTimeout(() => setLeaving(true), 1350);
    const b = setTimeout(() => done.current(), 1700);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  return (
    <div
      className={`rf-splash${leaving ? ' is-leaving' : ''}`}
      style={{ background: t.primary }}
      onClick={() => setLeaving(true)}
      onTransitionEnd={() => { if (leaving) done.current(); }}
      aria-hidden="true"
    >
      <div className="rf-splash__tag">
        <svg viewBox="0 0 200 270">
          <path d="M100 -400 L100 0 C100 18 92 30 100 46" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <g transform="rotate(-13 100 46)">
            <path d={TAG} fill="#fff" fillOpacity=".55" stroke={INK} strokeOpacity=".55" strokeWidth="5" strokeLinejoin="round" />
          </g>
          <path d={TAG} transform="translate(10 10)" fill={t.accent} />
          <path d={TAG} fill="#fff" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          <circle cx="100" cy="84" r="10" fill={t.primary} stroke={INK} strokeWidth="5" />
          <text x="100" y="192" textAnchor="middle" fontWeight="800" fontSize="74" fill={t.primary} stroke={INK} strokeWidth="2.5" paintOrder="stroke">%</text>
        </svg>
      </div>
      <div className="rf-splash__sparks">
        {SPARKS.map(([x, y], i) => (
          <span key={i} style={{ left: x, top: y, animationDelay: `${0.45 + i * 0.12}s` }}>✦</span>
        ))}
      </div>
      <div className="rf-splash__brand" style={{ color: t.primaryInk }}>
        <img src={brand.logo} alt="" />
        <span>{brand.name}</span>
      </div>
    </div>
  );
}
