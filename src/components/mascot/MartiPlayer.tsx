'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Marti-nin hərəkətləri: referans videodan fonu ayrılmış kadr dəstləri (public/brand/marti/*.webp),
 * canvas üzərində saniyədə 24 kadr oynadılır.
 */
const CELL = { w: 320, h: 360, cols: 8 };
const FPS = 24;

export type MartiAction = 'idle' | 'fly' | 'flip' | 'talk' | 'thumbs';

/** frames – kadr sayı; loop – "gedib-qayıdan" təkrarın başladığı kadr (yoxdursa bir dəfə oynayır) */
const CLIPS: Record<MartiAction, { frames: number; loop?: number }> = {
  idle: { frames: 29, loop: 0 },
  fly: { frames: 70, loop: 46 },
  flip: { frames: 45 },
  talk: { frames: 24 },
  thumbs: { frames: 38 }
};

/** Xana daxilində gözlərin yeri (0..1) – klik şüası buradan çıxır */
export const MARTI_EYES: [number, number][] = [[0.43, 0.27], [0.57, 0.27]];

/** n-ci addımda göstəriləcək kadr; null – klip bitib */
function frameAt(action: MartiAction, n: number): number | null {
  const { frames, loop } = CLIPS[action];
  if (n < frames) return n;
  if (loop === undefined) return null;
  const span = frames - 1 - loop;
  const k = (n - frames) % (span * 2);
  return k < span ? frames - 2 - k : loop + 1 + (k - span);
}

interface Props {
  action: MartiAction;
  /** eyni hərəkəti yenidən başlatmaq üçün */
  run: number;
  onDone: () => void;
}

export function MartiPlayer({ action, run, onDone }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sheets = useRef<Partial<Record<MartiAction, HTMLImageElement>>>({});
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  // bütün dəstlər əvvəlcədən yüklənir ki, hərəkət gecikməsin
  useEffect(() => {
    for (const id of Object.keys(CLIPS) as MartiAction[]) {
      if (sheets.current[id]) continue;
      const img = new Image();
      img.src = `/brand/marti/${id}.webp`;
      sheets.current[id] = img;
    }
  }, []);

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    const img = sheets.current[action];
    if (!ctx || !img) return;
    let raf = 0, start = 0, last = -1;
    const still = prefersReducedMotion();
    const tick = (now: number) => {
      if (!img.complete || !img.naturalWidth) { raf = requestAnimationFrame(tick); return; }
      if (!start) start = now;
      const f = still ? 0 : frameAt(action, Math.floor(((now - start) * FPS) / 1000));
      if (f === null) { done.current(); return; }
      if (f !== last) {
        last = f;
        ctx.clearRect(0, 0, CELL.w, CELL.h);
        ctx.drawImage(img, (f % CELL.cols) * CELL.w, Math.floor(f / CELL.cols) * CELL.h, CELL.w, CELL.h, 0, 0, CELL.w, CELL.h);
      }
      if (!still) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [action, run]);

  return <canvas ref={ref} className="marti__canvas" width={CELL.w} height={CELL.h} aria-hidden="true" />;
}
