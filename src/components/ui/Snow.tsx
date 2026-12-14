'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { introOpen } from '@/components/mascot/HeroIntro';
import { createPiles } from '@/lib/snow-piles';
import { snowStore } from '@/lib/snow-store';

/** z – dərinlik (0 uzaq, 1 yaxın): ölçü, sürət, yellənmə və şəffaflıq ondan asılıdır */
interface Flake { x: number; y: number; z: number; phase: number; freq: number }

const newFlake = (w: number, h: number): Flake => ({
  x: Math.random() * w,
  y: Math.random() * h,
  z: Math.random() ** 2.2, // uzaq (xırda) dənəciklər daha çoxdur
  phase: Math.random() * Math.PI * 2,
  freq: 0.4 + Math.random() * 0.9
});

/** Kənarı yumşaq ağ dənəcik bir dəfə çəkilir, sonra hər kadrda ölçüsü dəyişdirilərək istifadə olunur */
function sprite(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.45, 'rgb(255 255 255 / .85)');
  g.addColorStop(1, 'rgb(255 255 255 / 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

/** Yüngül qar: yağır və kartların üstünə yığılır. Yalnız tünd temada; "hərəkəti azalt" aktivdirsə çəkilmir. */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const on = useSyncExternalStore(snowStore.subscribe, snowStore.getSnapshot, snowStore.getServerSnapshot);

  useEffect(() => {
    if (!on) return;
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    let flakes: Flake[] = [];
    let w = 0, h = 0, raf = 0, last = 0;
    const dot = sprite();
    const piles = createPiles(layerRef.current!);
    const isDark = () => (document.documentElement.dataset.theme ?? (scheme.matches ? 'dark' : 'light')) === 'dark';
    let dark = isDark();

    const retheme = () => { dark = isDark(); };
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      // canvas-ın öz ölçüsü: innerWidth sürüşdürmə zolağını da sayır və qar kartlardan yana sürüşürdü
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.max(60, Math.min(180, (w * h) / 8000)));
      flakes = Array.from({ length: count }, (_, i) => flakes[i] ?? newFlake(w, h));
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0); // tab gizli qalandan sonra sıçrayış olmasın
      last = now;
      const t = now / 1000;
      const wind = Math.sin(t * 0.13) * 14 + Math.sin(t * 0.37) * 6;
      ctx.clearRect(0, 0, w, h);
      // açıq temada və giriş videosu ekranda olanda: nə yağır, nə yığılır
      if (!dark || introOpen()) { piles.clear(); return; }
      piles.update(now, dt);
      for (const f of flakes) {
        const fromY = f.y;
        f.y += (20 + f.z * 60) * dt;
        f.x += (wind * (0.4 + f.z) + Math.cos(t * f.freq + f.phase) * (8 + f.z * 18)) * dt;
        const size = 2.5 + f.z * 6.5;
        // yaxın dənəciklər kartın üstündə qalır, uzaqdakılar arxadan keçib gedir
        const stuck = f.z > 0.2 && piles.land(f.x, fromY, f.y, size);
        if (stuck || f.y > h + size) { f.y = -size; f.x = Math.random() * w; continue; }
        f.x = (f.x + w) % w;
        ctx.globalAlpha = 0.45 + f.z * 0.45;
        ctx.drawImage(dot, f.x - size / 2, f.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    };

    const start = () => {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, w, h);
      piles.clear();
      if (!still.matches) raf = requestAnimationFrame(frame);
    };

    resize();
    start();
    // sürüşdürmə zolağı yaranıb-itəndə pəncərə ölçüsü dəyişmir, canvas-ınkı dəyişir
    const sizeWatch = new ResizeObserver(resize);
    sizeWatch.observe(canvas);
    const themeWatch = new MutationObserver(retheme);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    still.addEventListener('change', start);
    scheme.addEventListener('change', retheme);
    return () => {
      cancelAnimationFrame(raf);
      piles.clear();
      themeWatch.disconnect();
      sizeWatch.disconnect();
      still.removeEventListener('change', start);
      scheme.removeEventListener('change', retheme);
    };
  }, [on]);

  if (!on) return null;

  return (
    <>
      <canvas ref={ref} className="snow" aria-hidden="true" />
      <div ref={layerRef} className="snow-piles" aria-hidden="true" />
    </>
  );
}
