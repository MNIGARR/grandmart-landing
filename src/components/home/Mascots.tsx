'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { CELL, FPS, frameAt, type MartiAction } from '@/components/mascot/MartiPlayer';
import { Section } from '@/components/ui/Section';
import { MASCOT_PROFILES, MASCOT_TEXT } from '@/data/mascots';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { getMascot, MASCOT_CHANGE, MASCOT_PICK, MASCOTS, ORDER, type MascotId } from '@/lib/mascot';

/** Kartdakı canlı maskot: ekranda görünəndə duruş kadrları oynayır, üzərinə gələndə salamlaşır */
function Sprite({ id, action, run, onDone }: { id: MascotId; action: MartiAction; run: number; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const img = new Image();
    img.src = `${MASCOTS[id].sheets}/${action}.webp`;
    let raf = 0, start = 0, last = -1, visible = false;
    const still = prefersReducedMotion();
    const tick = (now: number) => {
      raf = 0;
      if (!img.complete || !img.naturalWidth) { raf = requestAnimationFrame(tick); return; }
      if (!start) start = now;
      const f = still ? 0 : frameAt(action, Math.floor(((now - start) * FPS) / 1000));
      if (f === null) { done.current(); return; }
      if (f !== last) {
        last = f;
        ctx.clearRect(0, 0, CELL.w, CELL.h);
        ctx.drawImage(img, (f % CELL.cols) * CELL.w, Math.floor(f / CELL.cols) * CELL.h, CELL.w, CELL.h, 0, 0, CELL.w, CELL.h);
      }
      if (!still && visible) raf = requestAnimationFrame(tick);
    };
    // ekrandan kənarda olanda oynamır
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(canvas);
    raf = requestAnimationFrame(tick);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [id, action, run]);

  return <canvas ref={ref} className="crew__canvas" width={CELL.w} height={CELL.h} aria-hidden="true" />;
}

function Card({ id, index, current }: { id: MascotId; index: number; current: boolean }) {
  const p = MASCOT_PROFILES[id];
  const [move, setMove] = useState<{ action: MartiAction; run: number }>({ action: 'idle', run: 0 });
  const wave = () => setMove((m) => (m.action === 'idle' ? { action: p.wave, run: m.run + 1 } : m));

  return (
    <li className={`crew__card crew__card--${id}${current ? ' is-current' : ''}`} style={{ '--i': index } as CSSProperties} onPointerEnter={wave}>
      <div className="crew__stage">
        <span className="crew__glow" aria-hidden="true" />
        <span className="crew__podium" aria-hidden="true" />
        <Sprite id={id} action={move.action} run={move.run} onDone={() => setMove((m) => ({ action: 'idle', run: m.run + 1 }))} />
        {current && <span className="crew__badge">{MASCOT_TEXT.current}</span>}
      </div>
      <div className="crew__body">
        <span className="crew__role">{p.role}</span>
        <h3 className="crew__name">{p.name}</h3>
        <p className="crew__about">{p.about}</p>
        <ul className="crew__traits" aria-label={`${p.name}: bacarıqlar`}>
          {p.traits.map((t) => <li key={t}>{t}</li>)}
        </ul>
        <button
          className="crew__pick"
          type="button"
          aria-pressed={current}
          aria-label={MASCOT_TEXT.pickLabel(p.name)}
          onClick={() => { wave(); window.dispatchEvent(new CustomEvent(MASCOT_PICK, { detail: id })); }}
        >
          {current ? `✓ ${MASCOT_TEXT.current}` : MASCOT_TEXT.pick}
        </button>
      </div>
    </li>
  );
}

/** küncdəki maskot dəyişəndə bölmə yenilənir */
const subscribe = (cb: () => void) => {
  window.addEventListener(MASCOT_CHANGE, cb);
  return () => window.removeEventListener(MASCOT_CHANGE, cb);
};

/** Ana səhifə: maskotların tanıtımı; seçilən maskot küncdəki köməkçini əvəz edir (bax: Marti) */
export function Mascots() {
  const current = useSyncExternalStore(subscribe, getMascot, () => null);

  return (
    <Section id="maskotlar" titleId="crewTitle" eyebrow={MASCOT_TEXT.eyebrow} title={MASCOT_TEXT.title} lead={MASCOT_TEXT.lead}>
      <ul className="crew">
        {ORDER.map((id, i) => <Card key={id} id={id} index={i} current={current === id} />)}
      </ul>
    </Section>
  );
}
