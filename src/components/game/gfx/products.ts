import * as THREE from 'three';
import { FONT, rng, shade, type Kit } from './kit';
import type { Product } from '@/types';
import { PRODUCTS } from '@/data/products';
import { PRODUCT_BY_ID } from '@/data/market';
import { recipes, pastry } from './bakes';

export type Shape = 'box' | 'bag' | 'bottle' | 'jar' | 'can' | 'tray' | 'roll' | 'tub' | 'tube' | 'fruit' | 'banana' | 'long';
type Pattern = 'stripe' | 'dots' | 'wave' | 'band' | 'plain';

export interface Spec {
  shape: Shape;
  w: number;
  h: number;
  d: number;
  color: string;
  accent?: string;
  /** etiketdəki ad (oyun məhsullarında məhsulun adı götürülür) */
  title?: string;
  brand?: string;
  size?: string;
  pattern?: Pattern;
  cap?: string;
  /** şüşənin/qabın içindəki maye və ya məzmun rəngi */
  fill?: string;
  glass?: boolean;
  /** foto olmayanda etiketdəki rəsm */
  motif?: 'wheat' | 'choc' | 'cup' | 'drop' | 'bubbles' | 'leaf' | 'swirl';
  /** arabada və baxışda üzü yuxarı uzanır (qutu, paket, qab) */
  flat?: boolean;
  /** yanımalı meyvə: kürə nisbətini dəyişən böyük toxum */
  seed?: number;
}

/** Oyunda götürülə bilən məhsullar (ölçülər rəflərdəki yerləşməni təyin edir – dəyişmir) */
export const SPEC: Record<string, Spec> = {
  apple: { shape: 'fruit', w: 0.17, h: 0.16, d: 0.17, color: '#c8202f', accent: '#f0b429', seed: 1 },
  orange: { shape: 'fruit', w: 0.18, h: 0.17, d: 0.18, color: '#f58a0a', accent: '#ffb23d', seed: 2 },
  tomato: { shape: 'fruit', w: 0.16, h: 0.13, d: 0.16, color: '#e0301e', accent: '#f0603a', seed: 3 },
  banana: { shape: 'banana', w: 0.4, h: 0.14, d: 0.16, color: '#f2c81f' },
  'qaymaq-qatiq': { shape: 'tub', w: 0.2, h: 0.32, d: 0.2, color: '#f4f6f8', accent: '#2f8f4e', size: '250 q', glass: false },
  'akadia-feta': { shape: 'box', w: 0.3, h: 0.24, d: 0.14, color: '#f3efe2', accent: '#2b6fb8', size: '500 q', flat: true },
  'shirvan-file': { shape: 'tray', w: 0.4, h: 0.08, d: 0.3, color: '#1c1c1e', accent: '#d71920', size: '1 kq', flat: true },
  'shirvan-quarters': { shape: 'tray', w: 0.4, h: 0.09, d: 0.3, color: '#e9ecee', accent: '#d71920', size: '1 kq', flat: true },
  'barilla-fettuccine': { shape: 'box', w: 0.28, h: 0.4, d: 0.14, color: '#1d5fa8', accent: '#f0c419', size: '500 q', flat: true },
  'ankara-spaghetti': { shape: 'bag', w: 0.2, h: 0.42, d: 0.09, color: '#c2410c', accent: '#ffd23f', size: '500 q', flat: true },
  'zira-fig': { shape: 'jar', w: 0.2, h: 0.26, d: 0.2, color: '#d98e04', accent: '#7a3b12', fill: '#7c3a1c', cap: '#c9a227', glass: true, size: '350 q' },
  merci: { shape: 'box', w: 0.26, h: 0.26, d: 0.05, color: '#1f6b3a', accent: '#f4d36b', size: '250 q', flat: true },
  'final-tea': { shape: 'box', w: 0.22, h: 0.3, d: 0.14, color: '#1f5c3a', accent: '#e8c44a', size: '450 q', flat: true },
  'nescafe-classic-jar': { shape: 'jar', w: 0.18, h: 0.24, d: 0.18, color: '#6a1d12', accent: '#ffffff', fill: '#3b1f12', cap: '#b3231b', glass: true, size: '190 q' },
  borjomi: { shape: 'bottle', w: 0.15, h: 0.46, d: 0.15, color: '#2c6b3f', accent: '#f4f6f8', fill: '#2c6b3f', cap: '#c8a24a', glass: true, size: '500 ml' },
  'natura-pomegranate': { shape: 'box', w: 0.18, h: 0.4, d: 0.14, color: '#a5142c', accent: '#ffffff', size: '1 l', cap: '#fff' },
  fairy: { shape: 'bottle', w: 0.17, h: 0.4, d: 0.17, color: '#2fa84a', accent: '#ffd23f', fill: '#7ed957', cap: '#1d8a3a', size: '1 l', pattern: 'wave' },
  chaika: { shape: 'box', w: 0.34, h: 0.42, d: 0.2, color: '#1d6fd1', accent: '#ffffff', size: '400 q', pattern: 'stripe' },
  'aura-towel': { shape: 'roll', w: 0.26, h: 0.34, d: 0.26, color: '#f7f7f4', accent: '#3aa0d8', size: '2 rulon' },
  'sun-dispenser': { shape: 'bag', w: 0.24, h: 0.2, d: 0.09, color: '#4a7fd6', accent: '#ffffff', size: '1 paket', flat: true },
  'gliss-liquid-silk': { shape: 'bottle', w: 0.15, h: 0.4, d: 0.15, color: '#d49ab8', accent: '#ffffff', fill: '#e8a0c0', cap: '#ffffff', size: '400 ml', pattern: 'wave' },
  'rexona-invisible': { shape: 'can', w: 0.12, h: 0.4, d: 0.12, color: '#e8ecf4', accent: '#1d4ed8', size: '150 ml' },
  'pure-sense-soap': { shape: 'bottle', w: 0.17, h: 0.34, d: 0.17, color: '#f0c85a', accent: '#ffffff', fill: '#f3bf44', cap: '#f6f6f2', size: '300 ml', pattern: 'wave' },
  'garnier-color': { shape: 'box', w: 0.2, h: 0.3, d: 0.05, color: '#6b3a2a', accent: '#d9c28a', size: '110 ml', flat: true }
};

const produceColors: Record<string, string> = {
  'apple-pink-lady': '#db4151', 'apple-granny-smith': '#92b831', pear: '#bbca43',
  'orange-turkey': '#ff9020', grapefruit: '#efaa3f', mandarin: '#fa780d',
  mango: '#eb9a2a', coconut: '#805638', persimmon: '#e66113', cucumber: '#236a32',
  potato: '#c99a61', 'potato-fry': '#d4aa71', 'potato-grill': '#dca660', 'potato-red': '#bb6953',
  garlic: '#f2e7ca', 'pepper-carliston': '#8cbb36', carrot: '#ee7311', 'red-cabbage': '#793c67',
  broccoli: '#33773e', zucchini: '#688b35', 'pumpkin-mini': '#ea8721', greens: '#43852c'
};

const drinkColors: Record<string, string> = {
  'coca-cola-1l': '#341611', 'coca-cola-500': '#341611', 'pepsi-2l': '#211519',
  'fanta-orange': '#f18b11', 'laimon-mango': '#df9923', kazbegi: '#168039',
  'meysari-innabi': '#321c24', 'heritage-merlot': '#3a1a23', 'bio-vodka': '#bbdce6',
  'walker-red-label': '#a75d20', jameson: '#20442a', 'jack-daniels': '#6f3718', 'efes-zero': '#456a27'
};

function packageShape({ cat, sub, id }: Product): Shape {
  switch (cat) {
    case 'produce': return /cucumber|pepper|carrot|zucchini|greens/.test(id) ? 'long' : 'fruit';
    case 'fish': return /kürüsü|pastaları/.test(sub) ? 'jar' : 'tray';
    case 'meat': case 'eggs': case 'catering': return 'tray';
    case 'frozen': return id.includes('tray') ? 'tray' : 'bag';
    case 'alcohol': return 'bottle';
    case 'drinks': return /şirəsi|aromalı/.test(sub) ? 'box' : sub === 'Energetik içkilər' ? 'can' : 'bottle';
    case 'dairy': return /yağı|pendir|Kolbasa/.test(sub) ? 'box' : 'tub';
    case 'grocery':
      if (/yağı/.test(sub)) return 'bottle';
      if (/Cem|Dənəli/.test(sub)) return 'jar';
      return /çay|duz/.test(sub) ? 'box' : 'bag';
    case 'care':
      if (/Dezodorant/.test(sub)) return 'can';
      if (/Krem/.test(sub)) return 'tube';
      return /Şampun|Balzam|Duş|Sabun/.test(sub) || id === 'listerine-mint' ? 'bottle' : 'box';
    case 'home':
      if (/Kağız|Tualet kağızı/.test(sub)) return 'roll';
      if (/Salfet|tozlar/.test(sub)) return 'bag';
      return id === 'air-freshener' ? 'can' : id === 'finish' ? 'box' : 'bottle';
    case 'baby': return /püreləri/.test(sub) ? 'jar' : /şampunu|sabunu/.test(sub) ? 'bottle' : 'bag';
    case 'sweets': return /Qutu|Saqqız/.test(sub) ? 'box' : 'bag';
    case 'pets': return /konserv/.test(sub) && id.startsWith('whiskas') ? 'can' : 'bag';
    case 'flour': case 'dried': case 'bakery': return 'bag';
    default: return 'box';
  }
}

const dimensions: Record<Shape, [number, number, number]> = {
  box: [0.22, 0.3, 0.12], bag: [0.22, 0.31, 0.12], bottle: [0.145, 0.42, 0.145],
  jar: [0.18, 0.24, 0.18], can: [0.13, 0.28, 0.13], tray: [0.38, 0.1, 0.27],
  roll: [0.26, 0.34, 0.26], tub: [0.2, 0.23, 0.2], tube: [0.11, 0.26, 0.11],
  fruit: [0.17, 0.16, 0.17], long: [0.095, 0.25, 0.095], banana: [0.4, 0.15, 0.17]
};
const palette = ['#ab2433', '#176349', '#df8722', '#305394', '#722953', '#228aa4', '#723e22', '#e5bc5c'];

for (const product of PRODUCTS) {
  const { id, size, cat } = product;
  if (SPEC[id]) {
    SPEC[id].size = size;
    continue;
  }
  const seed = Array.from(id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const shape = packageShape(product);
  const [w, h, d] = dimensions[shape];
  const color = produceColors[id] ?? drinkColors[id] ?? palette[seed % palette.length];
  const accent = id.startsWith('coca-cola') ? '#da1422' : id.startsWith('pepsi') ? '#114ca3' : palette[(seed + 3) % palette.length];
  SPEC[id] = {
    shape, w, h, d, size, seed, color, accent: cat === 'produce' ? shade(color, 0.14) : accent,
    glass: cat === 'drinks' || cat === 'alcohol' || shape === 'jar',
    flat: shape === 'box' || shape === 'bag',
    cap: shape === 'bottle' || shape === 'jar' ? accent : undefined,
    pattern: seed % 2 ? 'wave' : 'stripe'
  };
}

for (const [id,[w,h,d,color]] of Object.entries(recipes)) {
  SPEC[id] = {shape:'tray',w,h,d,color,size:'1 ədəd'};
}
SPEC.cucumber = {shape:'long',w:.237,h:.042,d:.056,color:'#437639',size:'1 kq'};
for (const [id,s] of Object.entries(SPEC)) {
  if (s.shape === 'fruit' && !['red-cabbage','pumpkin-mini','coconut','broccoli'].includes(id)) {
    s.w*=.59; s.h*=.59; s.d*=.59;
  }
  if(id==='pear')s.h=.136;
  if(id==='mango')s.h=.111;
  if (['carrot','potato-fry','potato-grill'].includes(id))Object.assign(s,{shape:'bag',w:.18,d:.11,h:.24})
}
export const specOf = (key: string): Spec => SPEC[key];

interface Art {
  spec: Spec;
  title: string;
  img: HTMLImageElement | null;
  crop?: [number, number, number, number];
}

function wrapLines(g: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** Qablaşdırmanın ön üzünü (x,y,w,h düzbucaqlısında) çəkir */
function drawFront(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a: Art) {
  const s = a.spec;
  const accent = s.accent ?? '#ffd23f';
  const dark = isDark(s.color);
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (a.img && a.crop) {
    // Şüşənin boğazı və qapağı ayrıca modelləşdirilib. Etiketə yalnız gövdəni çəkirik.
    const [sx, sy, sw, sh] = a.crop;
    const bottle = s.shape === 'bottle';
    const inset = bottle ? 0.06 : 0.015;
    const top = bottle ? 0.36 : 0.025;
    const bottom = bottle ? 0.86 : 0.975;
    g.drawImage(a.img, sx + sw * inset, sy + sh * top, sw * (1 - 2 * inset), sh * (bottom - top), x, y, w, h);
    g.restore();
    return;
  }
  // fon: şaquli keçid
  const bg = g.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, shade(s.color, 0.08));
  bg.addColorStop(1, shade(s.color, -0.22));
  g.fillStyle = bg; g.fillRect(x, y, w, h);
  // naxış
  g.globalAlpha = 0.14;
  g.fillStyle = accent; g.strokeStyle = accent;
  if (s.pattern === 'stripe') { g.lineWidth = w * 0.06; for (let i = -h; i < w + h; i += w * 0.2) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + h * 0.6, y); g.stroke(); } }
  else if (s.pattern === 'dots') { for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + (i + (j % 2) * 0.5) * (w / 5), y + j * (h / 8), w * 0.025, 0, 7); g.fill(); } }
  else if (s.pattern === 'wave') { g.lineWidth = h * 0.018; for (let k = 0; k < 6; k++) { g.beginPath(); for (let i = 0; i <= w; i += 6) g.lineTo(x + i, y + h * (0.55 + k * 0.07) + Math.sin(i / w * 6.28 + k) * h * 0.025); g.stroke(); } }
  g.globalAlpha = 1;
  // dalğalı alt zolaq
  g.fillStyle = accent;
  g.beginPath(); g.moveTo(x, y + h * 0.86);
  for (let i = 0; i <= w; i += 6) g.lineTo(x + i, y + h * (0.86 + Math.sin(i / w * 9) * 0.012));
  g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
  // başlıq lenti
  const hh = h * 0.27;
  g.fillStyle = dark ? 'rgba(255,255,255,.96)' : 'rgba(255,255,255,.94)';
  g.fillRect(x, y + h * 0.04, w, hh);
  g.fillStyle = s.accent ?? '#d71920'; g.fillRect(x, y + h * 0.04 + hh, w, h * 0.012);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#d71920';
  g.font = `800 ${h * 0.045}px ${FONT}`;
  g.fillText((s.brand || 'MEGASTORE').toUpperCase(), x + w / 2, y + h * 0.04 + hh * 0.2, w * 0.86);
  g.fillStyle = '#221716';
  let fs = h * 0.082;
  g.font = `800 ${fs}px ${FONT}`;
  let lines = wrapLines(g, a.title, w * 0.88);
  while (lines.length > 2 && fs > 10) { fs -= 2; g.font = `800 ${fs}px ${FONT}`; lines = wrapLines(g, a.title, w * 0.88); }
  lines.slice(0, 2).forEach((ln, i, arr) => g.fillText(ln, x + w / 2, y + h * 0.04 + hh * (arr.length === 1 ? 0.62 : 0.5 + i * 0.28), w * 0.9));
  // mərkəz: foto çərçivəsi və ya naxışlı "qab"
  const px = x + w * 0.08, py = y + h * 0.04 + hh + h * 0.045, pw = w * 0.84, ph = h * 0.86 - py + y - h * 0.02;
  g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = w * 0.04; g.shadowOffsetY = w * 0.015;
  g.fillStyle = '#fffdf6'; roundRect(g, px, py, pw, ph, w * 0.06); g.fill();
  g.shadowColor = 'transparent';
  {
    // foto yoxdur: kateqoriyaya uyğun kiçik rəsm
    const cx = px + pw / 2, cy = py + ph / 2, r = Math.min(pw, ph) * 0.42;
    const rg = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    rg.addColorStop(0, shade(accent, 0.45)); rg.addColorStop(1, shade(accent, -0.05));
    g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.save(); g.translate(cx, cy); g.lineCap = 'round'; g.lineJoin = 'round';
    const ink = shade(s.color, -0.35);
    if (s.motif === 'wheat') {
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = r * 0.06;
      for (const dx of [-0.42, 0, 0.42]) {
        g.beginPath(); g.moveTo(dx * r, r * 0.8); g.quadraticCurveTo(dx * r * 1.1, 0, dx * r * 0.7, -r * 0.55); g.stroke();
        for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(dx * r * 0.85 - r * 0.1, -r * (0.05 + i * 0.12), r * 0.09, r * 0.045, -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(dx * r * 0.85 + r * 0.1, -r * (0.1 + i * 0.12), r * 0.09, r * 0.045, 0.5, 0, 7); g.fill(); }
      }
    } else if (s.motif === 'choc') {
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * r * 0.36, y = (j - 1) * r * 0.36;
        g.fillStyle = '#4a2a1a'; roundRect(g, x - r * 0.15, y - r * 0.15, r * 0.3, r * 0.3, r * 0.05); g.fill();
        g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(x - r * 0.12, y - r * 0.12, r * 0.24, r * 0.05);
      }
    } else if (s.motif === 'cup') {
      g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = r * 0.07;
      g.beginPath(); g.moveTo(-r * 0.5, -r * 0.1); g.lineTo(r * 0.5, -r * 0.1); g.quadraticCurveTo(r * 0.45, r * 0.55, 0, r * 0.55); g.quadraticCurveTo(-r * 0.45, r * 0.55, -r * 0.5, -r * 0.1); g.fill(); g.stroke();
      g.beginPath(); g.arc(r * 0.55, r * 0.12, r * 0.2, -1.2, 1.4); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = r * 0.06;
      for (const dx of [-0.25, 0.05, 0.3]) { g.beginPath(); g.moveTo(dx * r, -r * 0.25); g.bezierCurveTo(dx * r + r * 0.15, -r * 0.4, dx * r - r * 0.15, -r * 0.55, dx * r, -r * 0.72); g.stroke(); }
    } else if (s.motif === 'drop') {
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.beginPath(); g.moveTo(0, -r * 0.7); g.bezierCurveTo(r * 0.7, r * 0.05, r * 0.55, r * 0.7, 0, r * 0.7); g.bezierCurveTo(-r * 0.55, r * 0.7, -r * 0.7, r * 0.05, 0, -r * 0.7); g.fill();
      g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(r * 0.2, r * 0.25, r * 0.16, r * 0.3, 0.5, 0, 7); g.fill();
    } else if (s.motif === 'bubbles') {
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = r * 0.06; g.fillStyle = 'rgba(255,255,255,.35)';
      [[-0.3, -0.05, 0.38], [0.3, 0.25, 0.3], [0.1, -0.45, 0.2], [-0.3, 0.45, 0.17], [0.5, -0.25, 0.14]].forEach(([x, y, rr]) => { g.beginPath(); g.arc(x * r, y * r, rr * r, 0, 7); g.fill(); g.stroke(); });
    } else if (s.motif === 'leaf') {
      g.fillStyle = 'rgba(255,255,255,.95)';
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(0, r * 0.7); g.bezierCurveTo(sx * r * 0.9, r * 0.3, sx * r * 0.6, -r * 0.6, 0, -r * 0.7); g.bezierCurveTo(sx * r * 0.1, -r * 0.1, sx * r * 0.1, r * 0.3, 0, r * 0.7); g.fill(); }
    } else {
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = r * 0.07;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, r * (0.35 + k * 0.22), 0.4 + k, 2.2 + k); g.stroke(); }
    }
    g.restore();
  }
  // çəki/həcm nişanı
  if (s.size) {
    g.fillStyle = '#d71920';
    const bw = w * 0.34, bh = h * 0.07, bx = x + w * 0.62, by = y + h * 0.93 - bh / 2;
    roundRect(g, bx, by, bw, bh, bh / 2); g.fill();
    g.fillStyle = '#fff'; g.font = `800 ${bh * 0.6}px ${FONT}`; g.fillText(s.size, bx + bw / 2, by + bh / 2 + 1, bw * 0.9);
  }
  g.restore();
}

function isDark(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  return ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 < 110;
}

export interface Proto {
  group: THREE.Group;
  spec: Spec;
}

export function createProducts(k: Kit, nameOf: (id: string) => string, cucumber?: THREE.Mesh, scans=new Map<string,THREE.Mesh>()) {
  const variants: Record<string,[string,string?]>={
    apple:['Apple001'],'apple-pink-lady':['Apple002'],'apple-granny-smith':['Apple002','green'],
    pear:['Pear002'],mango:['Mango001'],
    orange:['Lemon001','orange'],'orange-turkey':['Lemon001','orange'],mandarin:['Lemon001','orange'],grapefruit:['Lemon001','grapefruit']
  }
  const distant = new Map<THREE.BufferGeometry,THREE.BufferGeometry>()
  const low = new Map<THREE.BufferGeometry,THREE.BufferGeometry>()
  function register(body:THREE.Mesh,shelf?:THREE.Mesh){
    if(shelf)low.set(body.geometry,shelf.geometry)
  }
  if(cucumber)register(cucumber,scans.get('Cucumber001Shelf'))
  const materialFor=(scan:THREE.Mesh,tint?:string)=>{
    const mat=(scan.material as THREE.MeshStandardMaterial).clone()
    mat.envMap=k.env;mat.envMapIntensity=.28;mat.roughness=.57
    if(tint==='green'){
      mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float skinLum=dot(diffuseColor.rgb,vec3(.6,.29,.11));
        diffuseColor.rgb=vec3(.68,1.12,.105)*skinLum+vec3(.025,.042,.003);`)}
      mat.customProgramCacheKey=()=>'green-apple'
    }else if(tint)mat.color.set(tint==='orange'?'#ff991e':'#ffc24c').convertSRGBToLinear()
    return mat
  }
  const cache = new Map<string, Proto>();
  const geoCache = new Map<string, THREE.BufferGeometry>();
  const q = k.lite ? 0.25 : 0.5;
  const pending = new Map<string, (img: HTMLImageElement) => void>();
  const active = new Set<HTMLImageElement>();

  // Kataloq fotolarının ağ haşiyəsini bir dəfə, kiçik ortaq canvas-da ölçürük.
  const sample = document.createElement('canvas');
  sample.width = sample.height = 64;
  const ctx = sample.getContext('2d', { willReadFrequently: true })!;
  function photoBounds(img: HTMLImageElement): Art['crop'] {
    ctx.clearRect(0, 0, 64, 64);
    ctx.drawImage(img, 0, 0, 64, 64);
    const pixels = ctx.getImageData(0, 0, 64, 64).data;
    let left = 64, top = 64, right = 0, bottom = 0;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const i = (64 * y + x) * 4;
      if (pixels[i + 3] < 128 || Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 230) continue;
      left = Math.min(x, left); right = Math.max(x + 1, right);
      top = Math.min(y, top); bottom = Math.max(y + 1, bottom);
    }
    if (right <= left || bottom <= top) return [0, 0, img.width, img.height];
    return [left * img.width / 64, top * img.height / 64, (right - left) * img.width / 64, (bottom - top) * img.height / 64];
  }

  function requestPhoto(id: string) {
    const draw = pending.get(id);
    if (!draw) return true;
    if (active.size >= (k.lite ? 2 : 3) || completed.length >= 4) return false;
    pending.delete(id);
    const image = new Image();
    active.add(image);
    image.decoding = 'async';
    image.src = PRODUCT_BY_ID[id].img;
    // onload alone may still decode synchronously at the first drawImage().
    image.decode().then(() => {
      if (active.delete(image)) completed.push(() => draw(image));
    }, () => active.delete(image));
    return true;
  }

  const completed: (() => void)[] = [];
  let nextUpload = 0;
  let idle: number | undefined;
  function upload(time: number) {
    if (!completed.length || time < nextUpload || idle !== undefined) return;
    const draw = () => {
      idle = undefined;
      completed.shift()?.();
      nextUpload = performance.now() + (k.lite ? 70 : 34);
    };
    // Crop, read pixels and paint at most one label between frames.
    if (typeof window.requestIdleCallback === 'function') {
      idle = window.requestIdleCallback((slot) => {
        if (slot.timeRemaining() >= 2 || slot.didTimeout) draw();
        else idle = window.requestIdleCallback(draw, { timeout: 120 });
      }, { timeout: 120 });
    } else draw();
  }
  function dispose() {
    if (idle !== undefined) window.cancelIdleCallback(idle);
    low.forEach((_,g)=>g.dispose());low.clear()
    distant.forEach((g,near)=>{g.dispose();near.dispose()});distant.clear()
    completed.length=0
    pending.clear();
    active.forEach(image => {
      image.onload = image.onerror = null;
      image.removeAttribute('src');
    });
    active.clear();
  }
  const rand = rng(99);

  /** foto sonradan yüklənəndə tekstura yenidən çəkilir */
  const labelTex = (W: number, H: number, id: string, spec: Spec, draw: (g: CanvasRenderingContext2D, art: Art) => void) => {
    const c = document.createElement('canvas');
    c.width = Math.round(W * q); c.height = Math.round(H * q);
    const g = c.getContext('2d') as CanvasRenderingContext2D;
    g.scale(q, q);
    const t = k.tex(c);
    const art: Art = { spec, title: spec.title ?? nameOf(id).split(',')[0].split(' (')[0], img: null };
    draw(g, art);
    pending.set(id, img => {
      g.clearRect(0, 0, W, H);
      draw(g, { ...art, img, crop: photoBounds(img) });
      t.needsUpdate = true;
    });
    return t;
  };

  const sideMat = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => k.mat(color, { roughness: 0.5, env: 0.35, ...extra });

  /** arxa üz: sadə rəng + barkod */
  const backTexCache = new Map<string, THREE.CanvasTexture>();
  const backTex = (color: string) => {
    let t = backTexCache.get(color);
    if (!t) {
      t = k.canvasTex(128, 192, (g) => {
        g.fillStyle = shade(color, -0.1); g.fillRect(0, 0, 128, 192);
        g.fillStyle = '#fff'; g.fillRect(34, 120, 60, 40);
        g.fillStyle = '#111';
        for (let i = 0; i < 24; i++) g.fillRect(38 + i * 2.3, 124, 1 + (i * 7 % 3), 26);
        g.fillStyle = isDark(color) ? '#ffffffcc' : '#00000066';
        for (let i = 0; i < 6; i++) g.fillRect(20, 26 + i * 12, 88 - (i % 3) * 18, 4);
      });
      backTexCache.set(color, t);
    }
    return t;
  };

  const lathe = (key: string, pts: [number, number][]) => {
    let g = geoCache.get(key);
    if (!g) { g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), k.lite ? 8 : 12); geoCache.set(key, g); }
    return g;
  };

  function build(key: string): Proto {
    const s = specOf(key);
    const grp = new THREE.Group();
    const part = (geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, shadow = true) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      grp.add(mesh);
      return mesh;
    };
    const lw = 256;
    const aspect = (w: number, h: number) => Math.min(512, Math.max(128, Math.round((lw * h) / w)));

    const variant=variants[key],scan=variant&&scans.get(variant[0])
    if (recipes[key]) {
      const food=pastry(key);
      const display=pastry(key,true);
      low.set(food,display);
      distant.set(display,pastry(key,true,true));
      part(food,k.mat('#ffffff',{vertexColors:true,roughness:key==='paxlava'?.36:.78,metalness:0}));
    } else if(scan){
      register(scan,scans.get(variant[0]+'Shelf'))
      const mesh=part(scan.geometry,materialFor(scan,variant[1]))
      mesh.scale.set(s.w,s.h,s.d)
    } else if (key==='cucumber' && cucumber){
      const model=part(cucumber.geometry,cucumber.material)
      model.scale.set(.78,.94,.88)
    } else if (s.shape === 'box') {
      const front = new THREE.MeshStandardMaterial({ map: labelTex(lw, aspect(s.w, s.h), key, s, (g, a) => drawFront(g, 0, 0, lw, aspect(s.w, s.h), a)), roughness: 0.38, metalness: 0.02, envMap: k.env, envMapIntensity: 0.5 });
      const side = sideMat(shade(s.color, -0.08));
      const back = new THREE.MeshStandardMaterial({ map: backTex(s.color), roughness: 0.5, envMap: k.env, envMapIntensity: 0.3 });
      const geo = new THREE.BoxGeometry(s.w, s.h, s.d);
      part(geo, [side, side, sideMat(shade(s.color, 0.04)), side, front, back], 0, s.h / 2);
      // şirə qutusunun qapağı
      if (s.cap) part(new THREE.CylinderGeometry(s.w * 0.1, s.w * 0.11, s.h * 0.035, 14), sideMat(s.cap), s.w * 0.28, s.h + s.h * 0.014, 0);
    } else if (s.shape === 'bag') {
      // yastıq formalı paket: ortada qabarıq, kənarlarda yapışdırılmış tikiş
      const W = s.w, H = s.h, D = s.d;
      const key2 = `bag:${W}:${H}:${D}`;
      let gf = geoCache.get(key2);
      if (!gf) {
        gf = new THREE.PlaneGeometry(W, H, 10, 16);
        const p = gf.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i) / W * 2, v = p.getY(i) / H * 2; // -1..1
          const sealV = Math.max(0, Math.abs(v) - 0.86) / 0.14;
          const sealU = Math.max(0, Math.abs(u) - 0.9) / 0.1;
          const bulge = (1 - u * u) * (1 - Math.pow(Math.abs(v), 3)) * (1 - sealV * 0.92) * (1 - sealU * 0.9);
          p.setZ(i, (D / 2) * Math.max(0.06, bulge));
        }
        gf.computeVertexNormals();
        geoCache.set(key2, gf);
      }
      const front = new THREE.MeshStandardMaterial({ map: labelTex(lw, aspect(W, H), key, s, (g, a) => { drawFront(g, 0, 0, lw, aspect(W, H), a); crimp(g, lw, aspect(W, H)); }), roughness: 0.3, metalness: 0.15, envMap: k.env, envMapIntensity: 0.7 });
      part(gf, front, 0, H / 2, 0);
      const gb = geoCache.get(`${key2}:back`) ?? gf.clone().rotateY(Math.PI);
      geoCache.set(`${key2}:back`, gb);
      part(gb, new THREE.MeshStandardMaterial({ map: backTex(s.color), roughness: 0.35, metalness: 0.15, envMap: k.env, envMapIntensity: 0.6 }), 0, H / 2, 0);
    } else if (s.shape === 'bottle' || s.shape === 'jar' || s.shape === 'tub' || s.shape === 'can' || s.shape === 'tube') {
      buildRound(s, key, part);
    } else if (s.shape === 'tray') {
      const tray = k.mat(s.color, { roughness: 0.45, env: 0.4 });
      part(new THREE.BoxGeometry(s.w, s.h * 0.62, s.d), tray, 0, s.h * 0.31);
      const W = 320, H = 240;
      const film = new THREE.MeshStandardMaterial({
        roughness: 0.14, metalness: 0.08, envMap: k.env, envMapIntensity: 0.9,
        map: labelTex(W, H, key, s, (g, a) => {
          g.fillStyle = '#d9a99a'; g.fillRect(0, 0, W, H);
          if (a.img) { const kk = Math.max(W / a.img.width, H / a.img.height); g.drawImage(a.img, (a.img.width - W / kk) / 2, (a.img.height - H / kk) / 2, W / kk, H / kk, 0, 0, W, H); }
          else { g.fillStyle = '#c98a7a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(70 + i * 44, 120 + (i % 2) * 20, 30, 22, 0.3 * i, 0, 7); g.fill(); } }
          g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(0, H - 62, W, 62);
          g.fillStyle = s.accent ?? '#d71920'; g.fillRect(0, H - 62, 10, 62);
          g.fillStyle = '#221716'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `800 26px ${FONT}`;
          g.fillText(a.title, 22, H - 36, W - 120);
          g.fillStyle = '#d71920'; g.font = `800 20px ${FONT}`; g.fillText(s.brand || 'MEGASTORE', 22, H - 14, 160);
          g.fillStyle = '#221716'; g.textAlign = 'right'; g.font = `800 24px ${FONT}`; g.fillText(s.size ?? '', W - 14, H - 24);
        })
      });
      const filmGeo = new THREE.PlaneGeometry(s.w * 0.92, s.d * 0.92);
      filmGeo.rotateX(-Math.PI / 2);
      part(filmGeo, film, 0, s.h * 0.645, 0, false);
      // tepsinin üst haşiyəsi
      part(new THREE.BoxGeometry(s.w * 1.01, s.h * 0.08, s.d * 1.01), tray, 0, s.h * 0.6);
    } else if (s.shape === 'roll') {
      const wrap = new THREE.MeshStandardMaterial({ map: labelTex(512, 220, key, s, (g, a) => { g.fillStyle = s.color; g.fillRect(0, 0, 512, 220); drawFront(g, 128, 0, 256, 220, a); }), roughness: 0.4, metalness: 0.05, envMap: k.env, envMapIntensity: 0.4 });
      const body = k.mat('#f4f1e8', { roughness: 0.95, env: 0.1 });
      part(new THREE.CylinderGeometry(s.w / 2, s.w / 2, s.h, 32), body, 0, s.h / 2);
      part(new THREE.CylinderGeometry(s.w / 2 + 0.004, s.w / 2 + 0.004, s.h * 0.56, 32, 1, true, -Math.PI, Math.PI * 2), wrap, 0, s.h / 2, 0, false);
      part(new THREE.CylinderGeometry(0.036, 0.036, s.h + 0.004, 16), k.mat('#8a7a62', { roughness: 0.9 }), 0, s.h / 2, 0, false);
    } else if (s.shape === 'banana') {
      const g0 = geoCache.get('banana') ?? (() => {
        const geos: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 4; i++) {
          const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.16, 0.09, 0), new THREE.Vector3(0, -0.035, 0), new THREE.Vector3(0.16, 0.1, 0));
          const tg = new THREE.TubeGeometry(curve, 12, 0.028, 6).toNonIndexed();
          const pos = tg.attributes.position as THREE.BufferAttribute;
          const col = new Float32Array(pos.count * 3);
          for (let v = 0; v < pos.count; v++) {
            const t = (pos.getX(v) + 0.16) / 0.32;
            const c = new THREE.Color(t < 0.06 || t > 0.95 ? 0x4a3b14 : t < 0.18 || t > 0.86 ? 0x9bb53a : 0xf2c81f).convertSRGBToLinear();
            col.set([c.r, c.g, c.b], v * 3);
          }
          tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
          tg.translate(0, 0.005 + (i % 2) * 0.015, -0.055 + i * 0.037);
          tg.deleteAttribute('uv');
          geos.push(tg);
        }
        const stem = new THREE.CylinderGeometry(0.018, 0.026, 0.05, 8).toNonIndexed();
        stem.rotateZ(Math.PI / 2.5); stem.translate(0.175, 0.115, 0);
        const sc = new Float32Array(stem.attributes.position.count * 3);
        for (let v = 0; v < sc.length; v += 3) { const c = new THREE.Color(0x5b4a1d).convertSRGBToLinear(); sc[v] = c.r; sc[v + 1] = c.g; sc[v + 2] = c.b; }
        stem.setAttribute('color', new THREE.BufferAttribute(sc, 3)); stem.deleteAttribute('uv');
        geos.push(stem);
        const merged = mergeGeos(geos);
        geoCache.set('banana', merged);
        return merged;
      })();
      part(g0, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, envMap: k.env, envMapIntensity: 0.3 }), 0, 0);
    } else if (s.shape === 'long') {
      const geo=new THREE.SphereGeometry(1,12,10),p=geo.attributes.position
      for(let i=0;i<p.count;i++){
        const y=p.getY(i),t=(y+1)*.5
        const r=key==='pepper-carliston'?.56+t*.55:1
        p.setXYZ(i,p.getX(i)*s.w*.47*r+Math.sin(t*Math.PI)*s.w*.09,t*s.h,p.getZ(i)*s.d*.46*r)
      }
      geo.computeVertexNormals()
      part(geo,k.mat(s.color,{roughness:.5,env:.24}))
      part(new THREE.CylinderGeometry(.003,.006,.022,6),k.mat('#4b6b2b'),0,s.h,0)
    } else {
      // meyvə
      const fr = s.w / 2;
      const gk = `fruit:${key}`;
      let g0 = geoCache.get(gk);
      if (!g0) {
        const sg = new THREE.SphereGeometry(fr, k.lite ? 8 : 11, k.lite ? 6 : 8);
        const p = sg.attributes.position as THREE.BufferAttribute;
        const col = new Float32Array(p.count * 3);
        const r2 = rng((s.seed ?? 1) * 7919);
        const base = new THREE.Color(s.color), alt = new THREE.Color(s.accent ?? s.color);
        const isApple = key.startsWith('apple');
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const ny = y / fr; // -1..1
          // alma/pomidor: yuxarıda çökəklik, aşağıda yastılanma
          const dimple = ny > 0.75 ? (ny - 0.75) * 0.9 : 0;
          const squash = ny < -0.6 ? 1 - (-0.6 - ny) * 0.3 : 1;
          const bump = key==='tomato'?1+.051*Math.cos(Math.atan2(z,x)*6)*Math.abs(ny):key === 'orange' ? 1 + (Math.sin(x * 190) * Math.sin(z * 170) * 0.012) : 1;
          const sc = (1 - dimple * 0.4) * squash * bump;
          p.setXYZ(i, x * sc, (y - dimple * fr * 0.18) * (s.h / s.w), z * sc);
          // rəng: qırmızı almada sarı yanaq
          const t = Math.max(0, Math.min(1, (isApple ? 0.55 : 0.3) + Math.sin(Math.atan2(x, z) * 1.3 + (s.seed ?? 0)) * 0.35 - ny * 0.2 + (r2() - 0.5) * 0.14));
          const c = base.clone().lerp(alt, t * (isApple ? 0.7 : 0.45)).convertSRGBToLinear();
          col.set([c.r, c.g, c.b], i * 3);
        }
        sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
        sg.computeVertexNormals();

        g0 = sg;
        geoCache.set(gk, g0);
      }
      if (key.startsWith('apple')||key==='pear') {
        part(new THREE.CylinderGeometry(.0015,.0025,.019,5),k.mat(key==='tomato'?'#385d1c':'#543620'),.002,s.h*.982,0).rotation.z=-.28
        const leaf=part(new THREE.SphereGeometry(1,7,4),k.mat('#45632a'),.009,s.h*.977,0)
        leaf.scale.set(.011,.0015,.005);leaf.rotation.z=.37
      }
      const skinMap=k.canvasTex(128,128,g=>{
        const random=rng(s.seed??5)
        g.fillStyle='#fff';g.fillRect(0,0,128,128)
        for(let i=0;i<1100;i++){
          g.globalAlpha=.06+random()*.22
          g.fillStyle=i%2?'#a38861':'#847252'
          const a=random()*1.5+.25
          g.fillRect(random()*128,random()*128,a,a)
        }
      })
      part(g0, new THREE.MeshStandardMaterial({vertexColors:true,map:skinMap,roughness:key==='tomato'?.37:.63,envMap:k.env,envMapIntensity:.32}),0,s.h/2);
      // sap və ya çiçək hissəsi
      if (key === 'tomato'){
        const verts:number[]=[]
        for(let j=0;j<6;j++){
          const angle=j*Math.PI/3,dx=Math.cos(angle),dz=Math.sin(angle)
          const r=.021+.006*Math.cos(7*j)
          verts.push(0,.002,0,dx*.008-dz*.005,.005,dz*.008+dx*.005,dx*r,-.002,dz*r, 0,.002,0,dx*r,-.002,dz*r,dx*.008+dz*.005,.005,dz*.008-dx*.005)
        }
        const leaves=new THREE.BufferGeometry()
        leaves.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));leaves.computeVertexNormals()
        const stem=k.mat('#486321',{side:THREE.DoubleSide,roughness:.84})
        part(leaves,stem,0,s.h*.968)
        part(new THREE.CylinderGeometry(.0015,.003,.016,5),stem,0,s.h*1.06).rotation.z=.29
      }
    }
    return { group: grp, spec: s };

    function crimp(g: CanvasRenderingContext2D, W: number, H: number) {
      g.fillStyle = 'rgba(255,255,255,.45)';
      for (const y0 of [0, H * 0.94]) { g.fillRect(0, y0, W, H * 0.06); g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 0; x < W; x += 4) g.fillRect(x, y0, 1.4, H * 0.06); g.fillStyle = 'rgba(255,255,255,.45)'; }
    }
  }

  function buildRound(s: Spec, key: string, part: (geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x?: number, y?: number, z?: number, shadow?: boolean) => THREE.Mesh) {
    const r = s.w / 2, h = s.h;
    const glassy = s.glass ?? s.shape === 'bottle';
    let body: THREE.Material;
    if (s.shape === 'bottle') {
      body = new THREE.MeshStandardMaterial({ color: k.srgb(s.fill ?? s.color), roughness: glassy ? 0.1 : 0.22, metalness: 0.05, envMap: k.env, envMapIntensity: glassy ? 1.1 : 0.8 });
    } else if (s.shape === 'jar') {
      body = new THREE.MeshStandardMaterial({ color: k.srgb(s.fill ?? s.color), roughness: 0.12, metalness: 0.05, envMap: k.env, envMapIntensity: 1 });
    } else if (s.shape === 'can') {
      body = new THREE.MeshStandardMaterial({ color: k.srgb('#cfd3d8'), roughness: 0.3, metalness: 0.85, envMap: k.env, envMapIntensity: 0.9 });
    } else {
      body = new THREE.MeshStandardMaterial({ color: k.srgb(s.color), roughness: 0.4, metalness: 0.02, envMap: k.env, envMapIntensity: 0.4 });
    }
    const capMat = k.mat(s.cap ?? '#d71920', { roughness: 0.3, metalness: s.shape === 'jar' ? 0.55 : 0.1, env: 0.8 });
    let labelTop = 0.2, labelH = 0.5, rad = r;
    if (s.shape === 'bottle') {
      const neck = r * 0.34;
      const pts: [number, number][] = [[0, 0], [r * 0.8, 0], [r * 0.97, h * 0.012], [r, h * 0.05], [r, h * 0.64], [r * 0.95, h * 0.72], [r * 0.7, h * 0.78], [neck * 1.15, h * 0.83], [neck, h * 0.86], [neck, h * 0.9], [0, h * 0.9]];
      part(lathe(`bottle:${key}`, pts), body, 0, 0);
      part(new THREE.CylinderGeometry(neck * 1.25, neck * 1.25, h * 0.1, 12), capMat, 0, h * 0.945);
      labelTop = 0.14; labelH = 0.5;
      if (key === 'fairy' || key === 'pure-sense-soap' || key === 'gliss-liquid-silk' || (s.pattern === 'wave' && PRODUCT_BY_ID[key].cat === 'home')) {
        // pompa/ağız: kiçik burun
        part(new THREE.BoxGeometry(neck * 1.1, h * 0.03, neck * 2.4), capMat, 0, h * 1.0, neck * 0.6, false);
      }
    } else if (s.shape === 'jar') {
      const pts: [number, number][] = [[0, 0], [r * 0.9, 0], [r, h * 0.04], [r, h * 0.84], [r * 0.94, h * 0.88], [r * 0.94, h * 0.9], [0, h * 0.9]];
      part(lathe(`jar:${key}`, pts), body, 0, 0);
      part(new THREE.CylinderGeometry(r * 0.99, r * 0.99, h * 0.1, 14), capMat, 0, h * 0.95);
      part(new THREE.TorusGeometry(r * 0.99, h * 0.008, 4, 14), capMat, 0, h * 0.9, 0, false).rotation.x = Math.PI / 2;
      labelTop = 0.12; labelH = 0.6;
    } else if (s.shape === 'tub') {
      // yuxarıda genişlənən qab, folqa qapaq
      const rb = r * 0.82;
      const pts: [number, number][] = [[0, 0], [rb * 0.92, 0], [rb, h * 0.03], [r, h * 0.94], [0, h * 0.94]];
      part(lathe(`tub:${key}`, pts), body, 0, 0);
      part(new THREE.CylinderGeometry(r * 1.03, r * 1.03, h * 0.045, 14), k.mat(s.accent ?? '#2f8f4e', { roughness: 0.25, metalness: 0.5, env: 0.9 }), 0, h * 0.965);
      rad = r; labelTop = 0.08; labelH = 0.72;
    } else if (s.shape === 'can') {
      const pts: [number, number][] = [[0, 0], [r * 0.82, 0], [r * 0.9, h * 0.015], [r, h * 0.045], [r, h * 0.93], [r * 0.9, h * 0.97], [r * 0.82, h]];
      pts.push([0, h]);
      part(lathe(`can:${key}`, pts), body, 0, 0);
      // qapaq: sprey / konserv halqası
      part(new THREE.CylinderGeometry(r * 0.78, r * 0.82, h * 0.025, 20), k.mat('#b8bcc2', { metalness: 0.8, roughness: 0.3, env: 0.9 }), 0, h * 1.005, 0, false);
      if (PRODUCT_BY_ID[key].cat === 'care' || key === 'air-freshener') part(new THREE.CylinderGeometry(r * 0.62, r * 0.7, h * 0.1, 18), k.mat(s.accent ?? '#1d4ed8', { roughness: 0.4 }), 0, h * 1.05, 0, false);
      labelTop = 0.05; labelH = 0.88;
    } else {
      // tüb: yastı + qapaq
      const tg = new THREE.CylinderGeometry(s.w / 2, s.w / 2 * 0.9, h * 0.86, 16);
      part(tg, body, 0, h * 0.5);
      part(new THREE.CylinderGeometry(s.w * 0.3, s.w * 0.3, h * 0.1, 14), capMat, 0, h * 0.04);
      labelTop = 0.1; labelH = 0.7;
    }
    // etiket: silindrin ətrafında; ön hissədə dizayn, qalanı sadə rəng
    const LW = 512, LH = 256;
    const labelMat = new THREE.MeshStandardMaterial({
      roughness: s.shape === 'can' ? 0.28 : 0.42, metalness: s.shape === 'can' ? 0.35 : 0.02, envMap: k.env, envMapIntensity: 0.55,
      map: labelTex(LW, LH, key, s, (g, a) => {
        g.fillStyle = shade(s.color, -0.1); g.fillRect(0, 0, LW, LH);
        drawFront(g, LW * 0.25, 0, LW / 2, LH, a);
        // yan hissələrdə uzanan zolaq
        if (!a.img) {
          g.fillStyle = s.accent ?? '#fff'; g.globalAlpha = 0.5; g.fillRect(0, LH * 0.86, LW, LH * 0.14); g.globalAlpha = 1;
        }
      })
    });
    const lh = h * labelH;
    const ly = (s.shape === 'bottle' || s.shape === 'jar' || s.shape === 'tub' || s.shape === 'can' ? h * labelTop : h * 0.1) + lh / 2;
    part(new THREE.CylinderGeometry(rad * (s.shape === 'tub' ? 0.99 : 1.012), rad * (s.shape === 'tub' ? 0.85 : 1.012), lh, k.lite ? 8 : 12, 1, true, -Math.PI, Math.PI * 2), labelMat, 0, ly, 0, false);
  }

  const mergeGeos = (list: THREE.BufferGeometry[]) => {
    // yalnız position + normal + color qalır
    const out = new THREE.BufferGeometry();
    const attrs = ['position', 'normal', 'color'] as const;
    attrs.forEach((n) => {
      const arrs = list.map((g) => g.attributes[n].array as Float32Array);
      const len = arrs.reduce((t, a) => t + a.length, 0);
      const buf = new Float32Array(len);
      let o = 0;
      arrs.forEach((a) => { buf.set(a, o); o += a.length; });
      out.setAttribute(n, new THREE.BufferAttribute(buf, 3));
    });
    return out;
  };

  const prototype = (key: string): Proto => {
    let p = cache.get(key);
    if (!p) cache.set(key, (p = build(key)));
    return p;
  };

  /** təsadüfi ox ətrafında kiçik meyl: meyvələr və yığılmış məhsullar eyni görünməsin */
  const jitter = (spec: Spec) => {
    const fruit = spec.shape === 'fruit';
    return {
      yaw: (rand() - 0.5) * (fruit ? 6.28 : spec.shape === 'bottle' || spec.shape === 'jar' || spec.shape === 'can' || spec.shape === 'tub' ? 0.9 : 0.16),
      dx: (rand() - 0.5) * (fruit ? 0.025 : 0.012),
      tilt: (rand() - 0.5) * (fruit ? 0.35 : 0.03),
      shade: 0.9 + rand() * 0.16
    };
  };

  function onProducePhoto(id: string, draw: (image: HTMLImageElement) => void) {
    pending.set(id, draw);
  }

  return { distantGeometry:(g:THREE.BufferGeometry)=>distant.get(g)??g,stockGeometry:(g:THREE.BufferGeometry)=>low.get(g)??g,prototype, jitter, requestPhoto, onProducePhoto, dispose, upload };
}
