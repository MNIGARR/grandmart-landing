'use client';

import { useCallback, useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/hooks/useReducedMotion';
import { getMascot, MASCOTS } from '@/lib/mascot';

/**
 * Marti-nin hərəkətləri: referans videodan fonu ayrılmış kadr dəstləri (public/brand/<maskot>/*.webp),
 * canvas üzərində saniyədə 24 kadr oynadılır.
 */
export const CELL = { w: 320, h: 360, cols: 8 };
const FPS = 24;

export type MartiAction = 'idle' | 'fly' | 'flip' | 'talk' | 'thumbs' | 'show' | 'dive';

/** frames – kadr sayı; loop – "gedib-qayıdan" təkrarın başladığı kadr (yoxdursa bir dəfə oynayır); fps – başqa sürətlə çəkilibsə */
const CLIPS: Record<MartiAction, { frames: number; loop?: number; fps?: number; file?: string }> = {
  idle: { frames: 11, loop: 0 },
  fly: { frames: 23, loop: 0 },
  flip: { frames: 23 },
  talk: { frames: 15 },
  thumbs: { frames: 15 },
  /** maskotun öz şousu: kadr sayı, sürət və fayl maskotdan gəlir (MASCOTS[...].show) */
  show: { frames: 1 },
  /** aşağı sürüşdürəndə oynayan hərəkət: o da maskotdan gəlir (MASCOTS[...].dive) */
  dive: { frames: 1 }
};
/** klipin parametrləri; şou və dalış görünən maskotun özünə məxsusdur */
const clip = (id: MartiAction): { frames: number; loop?: number; fps?: number; file?: string } =>
  id === 'show' || id === 'dive' ? MASCOTS[getMascot()][id] ?? CLIPS[id] : id === 'fly' || id === 'idle' ? { ...CLIPS[id], ...MASCOTS[getMascot()][id] } : CLIPS[id];
/** klipin kadr dəsti; dəyişəndə fayl adı da dəyişir ki, brauzer köhnəsini keşdən göstərməsin */
const fileOf = (id: MartiAction) => `${MASCOTS[getMascot()].sheets}/${clip(id).file ?? id}.webp`;
const clipsOf = () => (Object.keys(CLIPS) as MartiAction[]).filter((id) => MASCOTS[getMascot()].calm && (id === 'talk' || id === 'thumbs') ? false : id === 'flip' ? !MASCOTS[getMascot()].noFlip : id === 'fly' ? !MASCOTS[getMascot()].dive : (id !== 'show' && id !== 'dive') || MASCOTS[getMascot()][id]);

/** n-ci addımda göstəriləcək kadr; null – klip bitib */
function frameAt(action: MartiAction, n: number): number | null {
  const { frames, loop } = clip(action);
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
  /** maskot dəyişəndə artır – kadr dəsti yenidən seçilir */
  who: number;
  onDone: () => void;
}

export function MartiPlayer({ action, run, who, onDone }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sheets = useRef<Record<string, HTMLImageElement>>({});
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });

  /** kadr dəsti: bir dəfə yüklənir, yüklənmə alınmasa yenidən cəhd edilir */
  const sheet = useCallback((src: string) => {
    let img = sheets.current[src];
    if (!img || (img.complete && !img.naturalWidth)) {
      img = new Image();
      img.src = src;
      sheets.current[src] = img;
    }
    return img;
  }, []);

  // görünən maskotun dəstləri: duruş dərhal, qalanları səhifə yükləndikdən sonra (ilk açılış yüngül olsun)
  useEffect(() => {
    const load = (id: MartiAction) => sheet(fileOf(id));
    load('idle');
    if (MASCOTS[getMascot()].dive) load('dive'); // ilk aşağı sürüşdürmədə gözlətməsin
    if (MASCOTS[getMascot()].show) load('show'); // şou böyükdür: maskot gələn kimi yüklənir ki, toxunanda gözlətməsin
    const later = window.setTimeout(() => clipsOf().forEach(load), 3500);
    return () => window.clearTimeout(later);
  }, [who, sheet]);

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    let img = sheet(fileOf(action));
    if (!ctx || !img) return;
    let raf = 0, start = 0, last = -1, waitFrom = 0;
    const still = prefersReducedMotion();
    const tick = (now: number) => {
      if (!img.complete || !img.naturalWidth) {
        // kadr dəsti uzun müddət gəlmirsə (zəif şəbəkə) maskot həmin hərəkətdə ilişib qalmasın: dayanma vəziyyətinə qayıdır
        if (!waitFrom) waitFrom = now;
        else if (now - waitFrom > 4000) { done.current(); return; }
        if (img.complete) img = sheet(img.getAttribute('src')!);
        raf = requestAnimationFrame(tick);
        return;
      }
      if (!start) start = now;
      const f = still ? 0 : frameAt(action, Math.floor(((now - start) * (clip(action).fps ?? FPS)) / 1000));
      if (f === null) { done.current(); return; }
      if (f !== last) {
        last = f;
        ctx.canvas.dataset.clip = action; // göz şüası hansı kadrın göründüyünü buradan bilir
        ctx.canvas.dataset.frame = String(f);
        ctx.canvas.dataset.who = getMascot();
        const feet = action === 'fly' ? MASCOTS[getMascot()].feet?.[f] : undefined;
        if (feet) { // alov ayaqların altından çıxsın: yer kadra görə dəyişir
          const box = ctx.canvas.parentElement!.style;
          [feet[0] / CELL.w, feet[1] / CELL.h, feet[2] / CELL.w, feet[3] / CELL.h].forEach((v, i) => box.setProperty(['--f1x', '--f1y', '--f2x', '--f2y'][i], (v * 100).toFixed(1) + '%'));
        }
        ctx.clearRect(0, 0, CELL.w, CELL.h);
        ctx.drawImage(img, (f % CELL.cols) * CELL.w, Math.floor(f / CELL.cols) * CELL.h, CELL.w, CELL.h, 0, 0, CELL.w, CELL.h);
      }
      if (!still) raf = requestAnimationFrame(tick);
      else if (action !== 'idle') done.current(); // hərəkət azaldılıb: ilk kadr çəkilir, maskot hərəkətdə ilişib qalmır
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [action, run, who, sheet]);

  return <canvas ref={ref} className="marti__canvas" width={CELL.w} height={CELL.h} aria-hidden="true" />;
}
