/** Prosedur teksturalar: heç bir xarici fayl yoxdur, hamısı canvas-da çəkilir və bir dəfə yaradılır. */
import * as THREE from 'three';
import { rng, type Kit } from './kit';

const repeat = (t: THREE.Texture, x: number, y: number) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(x, y);
  return t;
};

export interface Rect { x0: number; x1: number; z0: number; z1: number }

/** Mağaza döşəməsi: 60 sm-lik cilalı farfor plitələr (4×4 blok), hər plitənin tonu azca fərqlənir, aralarında tikiş */
export function floorTiles(k: Kit, w: number, d: number) {
  const N = 4, T = 256, size = N * T;
  const rand = rng(7);
  const base = document.createElement('canvas');
  base.width = base.height = size;
  const g = base.getContext('2d') as CanvasRenderingContext2D;
  const rough = document.createElement('canvas');
  rough.width = rough.height = size;
  const gr = rough.getContext('2d') as CanvasRenderingContext2D;
  const bump = document.createElement('canvas');
  bump.width = bump.height = size;
  const gb = bump.getContext('2d') as CanvasRenderingContext2D;
  gr.fillStyle = '#4a4a4a'; gr.fillRect(0, 0, size, size);
  gb.fillStyle = '#c8c8c8'; gb.fillRect(0, 0, size, size);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * T, y = j * T;
    const tone = 196 + Math.round((rand() - 0.5) * 9);
    g.fillStyle = `rgb(${tone},${tone - 2},${tone - 8})`;
    g.fillRect(x, y, T, T);
    // yumşaq mərmər damarları
    g.save();
    g.beginPath(); g.rect(x, y, T, T); g.clip();
    for (let v = 0; v < 3; v++) {
      g.strokeStyle = `rgba(${150 + rand() * 40},${145 + rand() * 40},${135 + rand() * 40},${0.05 + rand() * 0.07})`;
      g.lineWidth = 1 + rand() * 2.5;
      g.beginPath();
      const sx = x + rand() * T, sy = y + rand() * T;
      g.moveTo(sx, sy);
      g.bezierCurveTo(sx + (rand() - 0.5) * 160, sy + (rand() - 0.5) * 160, sx + (rand() - 0.5) * 200, sy + (rand() - 0.5) * 200, sx + (rand() - 0.5) * 260, sy + (rand() - 0.5) * 260);
      g.stroke();
    }
    for (let s = 0; s < 260; s++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(110,104,92,.1)';
      g.fillRect(x + rand() * T, y + rand() * T, 1 + rand() * 2, 1 + rand() * 2);
    }
    // plitənin kənarında işıq-kölgə eğimi (kənar cilası)
    const edge = g.createLinearGradient(x, y, x + T, y + T);
    edge.addColorStop(0, 'rgba(255,255,255,.14)'); edge.addColorStop(0.5, 'rgba(255,255,255,0)'); edge.addColorStop(1, 'rgba(0,0,0,.05)');
    g.fillStyle = edge; g.fillRect(x, y, T, T);
    g.restore();
    // parlaqlıq: bəzi plitələr daha az cilalıdır (yeriyiş izləri)
    const rv = 60 + Math.round(rand() * 28);
    gr.fillStyle = `rgb(${rv},${rv},${rv})`;
    gr.fillRect(x, y, T, T);
    for (let s = 0; s < 14; s++) {
      gr.strokeStyle = `rgba(150,150,150,${0.1 + rand() * 0.18})`;
      gr.lineWidth = 1 + rand() * 3;
      gr.beginPath();
      const sx = x + rand() * T, sy = y + rand() * T;
      gr.moveTo(sx, sy); gr.lineTo(sx + (rand() - 0.5) * 120, sy + (rand() - 0.5) * 120); gr.stroke();
    }
  }
  // tikişlər
  for (let n = 0; n <= N; n++) {
    const p = n * T;
    for (const [c, ctx, wd] of [['#9d9a90', g, 3], ['#e9e7e0', g, 1], ['#ffffff', gr, 4], ['#222222', gb, 4]] as const) {
      ctx.strokeStyle = c; ctx.lineWidth = wd;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    }
  }
  const map = repeat(k.tex(base), w / 2.4, d / 2.4);
  const roughMap = repeat(k.tex(rough, false), w / 2.4, d / 2.4);
  const bumpMap = repeat(k.tex(bump, false), w / 2.4, d / 2.4);
  return { map, roughMap, bumpMap };
}

/** Döşəmənin üstünə çəkilən "bişmiş" kölgə: rəflərin dibi, divar kənarları, müştəri keçidləri */
export function floorShade(k: Kit, area: Rect, solids: Rect[], lamps: Rect[]) {
  const ppm = k.lite ? 24 : 40;
  const W = Math.round((area.x1 - area.x0) * ppm), H = Math.round((area.z1 - area.z0) * ppm);
  const X = (x: number) => (x - area.x0) * ppm, Z = (z: number) => (z - area.z0) * ppm;
  // kölgə: ofset hiylası ilə (bütün brauzerlərdə işləyir) yumşaq kölgəli düzbucaqlılar
  const draw = (alpha: number, blur: number, grow: number, list: Rect[], color = '0,0,0') => {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    const OFF = 6000;
    g.shadowColor = `rgba(${color},${alpha})`;
    g.shadowBlur = blur * ppm;
    g.shadowOffsetX = OFF;
    g.fillStyle = '#000';
    list.forEach((r) => g.fillRect(X(r.x0 - grow) - OFF, Z(r.z0 - grow), (r.x1 - r.x0 + grow * 2) * ppm, (r.z1 - r.z0 + grow * 2) * ppm));
    return c;
  };
  const ao = document.createElement('canvas');
  ao.width = W; ao.height = H;
  const g = ao.getContext('2d') as CanvasRenderingContext2D;
  g.drawImage(draw(0.75, 0.35, 0.02, solids), 0, 0);
  g.drawImage(draw(0.4, 0.9, 0.05, solids), 0, 0);
  // divarlar boyu qaranlıq zolaq (divardan 0.7 m-ə qədər yumşalır)
  const B = area;
  const fade = (xa: number, za: number, xb: number, zb: number) => {
    const gr = g.createLinearGradient(X(xa), Z(za), X(xb), Z(zb));
    gr.addColorStop(0, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  };
  g.save();
  g.beginPath(); g.rect(0, 0, X(B.x0 + 0.7), H); g.clip(); fade(B.x0, 0, B.x0 + 0.7, 0); g.restore();
  g.save();
  g.beginPath(); g.rect(X(B.x1 - 0.7), 0, W, H); g.clip(); fade(B.x1, 0, B.x1 - 0.7, 0); g.restore();
  g.save();
  g.beginPath(); g.rect(0, 0, W, Z(B.z0 + 0.7)); g.clip(); fade(0, B.z0, 0, B.z0 + 0.7); g.restore();
  g.save();
  g.beginPath(); g.rect(0, Z(B.z1 - 0.7), W, H); g.clip(); fade(0, B.z1, 0, B.z1 - 0.7); g.restore();
  const shadeTex = k.tex(ao, false);

  // işıq hovuzları: lampaların altında döşəmədə yumşaq parıltı (additive)
  const glow = document.createElement('canvas');
  glow.width = W; glow.height = H;
  const gg = glow.getContext('2d') as CanvasRenderingContext2D;
  gg.drawImage(draw(0.5, 1.5, 0.1, lamps, '255,244,225'), 0, 0);
  const glowTex = k.tex(glow, false);
  return { shadeTex, glowTex };
}

/** Asma tavan: 60×60 sm mineral lövhələr və T-profil şəbəkəsi */
export function ceilingTiles(k: Kit, w: number, d: number) {
  const rand = rng(21);
  const t = k.canvasTex(512, 512, (g) => {
    g.fillStyle = '#dcdfdc'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) { g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(110,116,112,.22)'; g.fillRect(rand() * 512, rand() * 512, 1 + rand() * 2, 1 + rand() * 2); }
    g.strokeStyle = '#f4f5f3'; g.lineWidth = 10; g.strokeRect(0, 0, 512, 512); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
    g.strokeStyle = '#8d9390'; g.lineWidth = 2; g.strokeRect(5, 5, 502, 502); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
  });
  return repeat(t, w / 1.2, d / 1.2);
}

/** Divar boyası: çox zərif ləkəli ağ */
export function wallPaint(k: Kit) {
  const rand = rng(33);
  const t = k.canvasTex(256, 256, (g) => {
    g.fillStyle = '#f1efea'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,.4)' : 'rgba(150,140,120,.07)'; g.fillRect(rand() * 256, rand() * 256, 2 + rand() * 6, 2 + rand() * 6); }
  });
  return repeat(t, 4, 2);
}

/** Rəfin arxa paneli: deşikli metal lövhə (perforasiya), şaquli yuvalarla */
export function pegboard(k: Kit, tone = '#8f959c') {
  const t = k.canvasTex(256, 256, (g) => {
    g.fillStyle = tone; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(0,0,0,.45)';
    for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.06)';
    for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) { g.beginPath(); g.arc(x - 0.6, y - 0.8, 2, 0, Math.PI * 2); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Yumşaq dairəvi/oval parıltı (additive sprite və lövhə arxası üçün) */
export function softGlow(k: Kit, inner = 'rgba(255,255,255,1)', rect = false) {
  return k.canvasTex(128, 128, (g) => {
    if (rect) {
      const gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, inner); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const gx = g.createLinearGradient(0, 0, 128, 0);
      gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 128, 128);
      return;
    }
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, inner); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }, false);
}

/** Taxta lövhələr: üfüqi tahtalar, damarlar və tikişlər (şənbə qutuları, rəf başlıqları) */
export function woodSlats(k: Kit, base = '#b98a55', planks = 6) {
  const rand = rng(55);
  const t = k.canvasTex(256, 256, (g) => {
    const h = 256 / planks;
    for (let i = 0; i < planks; i++) {
      const tone = 0.86 + rand() * 0.22;
      const n = parseInt(base.slice(1), 16);
      g.fillStyle = `rgb(${Math.min(255, ((n >> 16) & 255) * tone) | 0},${Math.min(255, ((n >> 8) & 255) * tone) | 0},${Math.min(255, (n & 255) * tone) | 0})`;
      g.fillRect(0, i * h, 256, h);
      for (let v = 0; v < 9; v++) { g.strokeStyle = `rgba(70,40,15,${0.05 + rand() * 0.1})`; g.lineWidth = 0.6 + rand(); g.beginPath(); const y = i * h + rand() * h; g.moveTo(0, y); g.bezierCurveTo(80, y + (rand() - 0.5) * 5, 170, y + (rand() - 0.5) * 5, 256, y + (rand() - 0.5) * 3); g.stroke(); }
      g.fillStyle = 'rgba(40,22,8,.55)'; g.fillRect(0, i * h, 256, 1.6);
      g.fillStyle = 'rgba(255,230,190,.12)'; g.fillRect(0, i * h + 1.6, 256, 1.4);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
