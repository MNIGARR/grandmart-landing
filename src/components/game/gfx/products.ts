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
// Pale Azerbaijani zucchini and a tarragon bunch lie lengthwise (along X) like the cucumber.
SPEC.zucchini = {shape:'long',w:.22,h:.06,d:.06,color:'#a3c672',size:'1 kq'};
SPEC.greens = {shape:'long',w:.26,h:.05,d:.09,color:'#6aa543',size:'1 ədəd'};
// Butternut: stands on its bulb, narrow neck up.
SPEC['pumpkin-mini'] = {shape:'fruit',w:.118,h:.2,d:.118,color:'#e2b277',size:'1 kq'};
// Long, pale-green Carliston pepper, lying with the stalk towards +X.
SPEC['pepper-carliston'] = {shape:'long',w:.19,h:.04,d:.04,color:'#cbdd7c',size:'1 kq'};
SPEC['red-cabbage'] = {shape:'fruit',w:.17,h:.155,d:.17,color:'#6a2c6c',size:'1 kq'};
SPEC.broccoli = {shape:'fruit',w:.15,h:.17,d:.15,color:'#3b7a32',size:'1 kq'};
// Long red potato lies lengthwise like the cucumber; garlic bulbs pile loose.
SPEC['potato-red'] = {shape:'long',w:.16,h:.064,d:.064,color:'#9e4c44',size:'1 kq'};
SPEC.potato = {shape:'fruit',w:.085,h:.058,d:.066,color:'#d6b47a',size:'1 kq'};
SPEC.garlic = {shape:'fruit',w:.064,h:.07,d:.064,color:'#eee6d8',size:'1 kq'};
// Real-world sizes: grapefruit is clearly bigger than an orange, the "Şişburun" persimmon
// is taller than wide with a pointed end, and a husked coconut is a fibrous brown egg.
SPEC.grapefruit = {shape:'fruit',w:.122,h:.112,d:.122,color:'#f2a24c',size:'1 kq'};
SPEC.persimmon = {shape:'fruit',w:.082,h:.088,d:.082,color:'#ef6410',size:'1 kq'};
SPEC.coconut = {shape:'fruit',w:.122,h:.13,d:.116,color:'#7b5131',size:'1 ədəd'};
for (const [id,s] of Object.entries(SPEC)) {
  if (s.shape === 'fruit' && !['red-cabbage','pumpkin-mini','coconut','broccoli','potato-red','garlic','potato','grapefruit','persimmon'].includes(id)) {
    s.w*=.59; s.h*=.59; s.d*=.59;
  }
  if(id==='pear')s.h=.136;
  if(id==='mango')s.h=.111;
  if (['potato-fry','potato-grill'].includes(id))Object.assign(s,{shape:'bag',w:.18,d:.11,h:.24})
  // A clear pack of carrots lies on the produce table, label up.
  if (id==='carrot')Object.assign(s,{shape:'bag',w:.25,h:.075,d:.14,color:'#ef7a1c',flat:false})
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
    pear:['Pear002'],mango:['Mango001'],potato:['Potato001','matte'],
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
    }else if(tint==='matte'){
      mat.roughness=.8;mat.side=THREE.FrontSide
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
    } else if (key==='zucchini') {
      buildZucchini(s, part);
    } else if (key==='greens') {
      buildTarragon(s, part);
    } else if (key==='pumpkin-mini') {
      buildButternut(s, part);
    } else if (key==='pepper-carliston') {
      buildPepper(s, part);
    } else if (key==='red-cabbage') {
      buildCabbage(s, part);
    } else if (key==='broccoli') {
      buildBroccoli(s, part);
    } else if (key==='persimmon') {
      buildPersimmon(s, part);
    } else if (key==='coconut') {
      buildCoconut(s, part);
    } else if (key in CITRUS) {
      buildCitrus(key, s, part);
    } else if (key==='potato') {
      buildPotato(s, part);
    } else if (key==='potato-red') {
      buildRedPotato(s, part);
    } else if (key==='garlic') {
      buildGarlic(s, part);
    } else if (key==='carrot') {
      buildCarrotPack(key, s, part);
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
      buildBananas(part);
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

  type Part = (geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x?: number, y?: number, z?: number, shadow?: boolean) => THREE.Mesh;

  /** Skin texture for lathe bodies: u goes around, v along the length. */
  function skin(base: string, draw: (g: CanvasRenderingContext2D, random: () => number) => void) {
    return k.canvasTex(256, 128, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, 256, 128);
      draw(g, rng(base.length * 7919 + base.charCodeAt(1)));
    });
  }

  // Light-green Azerbaijani zucchini: slightly club-shaped, faintly ribbed,
  // speckled skin, green stalk at the narrow end and a blossom scar at the wide one.
  function buildZucchini(s: Spec, part: Part) {
    const L = s.w, R = s.h / 2;
    let geo = geoCache.get('zucchini');
    if (!geo) {
      const pts: THREE.Vector2[] = [];
      const N = 20;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const end = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * t - 1), 6)), 0.22);
        pts.push(new THREE.Vector2(R * (1 - 0.2 * t) * end, (t - 0.5) * L));
      }
      geo = new THREE.LatheGeometry(pts, k.lite ? 10 : 14);
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        const rib = 1 + 0.028 * Math.cos(Math.atan2(z, x) * 6);
        p.setXYZ(i, x * rib, p.getY(i), z * rib);
      }
      geo.rotateZ(-Math.PI / 2); // stalk end towards +X
      geo.translate(0, R, 0);
      geo.computeVertexNormals(); weld(geo);
      geoCache.set('zucchini', geo);
    }
    const map = skin('#9fc36c', (g, random) => {
      g.globalAlpha = 0.22; g.fillStyle = '#6f9a45';
      for (let x = 0; x < 256; x += 256 / 12) g.fillRect(x + random() * 4, 0, 5 + random() * 4, 128);
      g.fillStyle = '#e2f0c4';
      for (let i = 0; i < 900; i++) {
        g.globalAlpha = 0.25 + random() * 0.45;
        g.fillRect(random() * 256, random() * 128, 0.8 + random() * 1.6, 1 + random() * 2.5);
      }
      g.globalAlpha = 1;
    });
    part(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.46, envMap: k.env, envMapIntensity: 0.3 }));
    const stalk = part(new THREE.CylinderGeometry(0.0065, 0.0105, 0.026, 7), k.mat('#5d7f2c', { roughness: 0.8 }), L / 2 + 0.006, R, 0);
    stalk.rotation.z = Math.PI / 2;
    const scar = part(new THREE.SphereGeometry(1, 7, 5), k.mat('#b19a55', { roughness: 0.9 }), -L / 2 + 0.001, R, 0, false);
    scar.scale.set(0.002, 0.006, 0.006);
  }

  // Tarragon bunch: thin stalks gathered at the cut end with a rubber band,
  // narrow leaves fanning out towards the tips. Built as cheap double-sided quads.
  function buildTarragon(s: Spec, part: Part) {
    let geo = geoCache.get('tarragon');
    if (!geo) {
      const L = s.w, random = rng(4242);
      const pos: number[] = [], col: number[] = [];
      const c = new THREE.Color(), dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      const tint = () => c.set(random() < 0.5 ? '#5f9a3a' : '#7fb556').offsetHSL(0, 0, (random() - 0.5) * 0.08).convertSRGBToLinear();
      const tri = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3) => {
        for (const v of [a, b, d]) { pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
      };
      const stems = k.lite ? 7 : 10;
      for (let n = 0; n < stems; n++) {
        // A stalk runs from the band to a spread-out tip.
        const a0 = (n / stems) * Math.PI * 2 + random();
        const start = new THREE.Vector3(-L / 2, s.h * 0.42 + Math.sin(a0) * 0.006, Math.cos(a0) * 0.008);
        const tip = new THREE.Vector3(L / 2 - random() * 0.03, s.h * (0.3 + random() * 0.5), (random() - 0.5) * s.d * 0.85);
        dir.subVectors(tip, start);
        side.crossVectors(dir, up).normalize().multiplyScalar(0.0013);
        c.set('#6d8f3c').convertSRGBToLinear();
        const s0 = start.clone().add(side), s1 = start.clone().sub(side), t0 = tip.clone().add(side), t1 = tip.clone().sub(side);
        tri(s0, s1, t1); tri(s0, t1, t0);
        const leaves = k.lite ? 7 : 11;
        for (let j = 0; j < leaves; j++) {
          const u = 0.3 + 0.7 * (j / leaves) + random() * 0.04;
          const base = start.clone().lerp(tip, Math.min(1, u));
          const len = 0.028 + random() * 0.022;
          const spread = (j % 2 ? 1 : -1) * (0.35 + random() * 0.4);
          const along = dir.clone().normalize().applyAxisAngle(up, spread);
          along.y += (random() - 0.3) * 0.5;
          along.normalize();
          const width = new THREE.Vector3().crossVectors(along, up).normalize().multiplyScalar(0.0024 + random() * 0.0012);
          width.y += 0.0012;
          const mid = base.clone().addScaledVector(along, len * 0.4);
          const end = base.clone().addScaledVector(along, len);
          tint();
          tri(base, mid.clone().add(width), end);
          tri(base, end, mid.clone().sub(width));
        }
      }
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.computeVertexNormals();
      geoCache.set('tarragon', geo);
    }
    part(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.72, envMap: k.env, envMapIntensity: 0.22 }), 0, 0, 0, false);
    const band = part(new THREE.CylinderGeometry(0.011, 0.011, 0.007, 10, 1, true), k.mat('#c8312b', { roughness: 0.6 }), -s.w / 2 + 0.035, s.h * 0.42, 0, false);
    band.rotation.z = Math.PI / 2;
  }

  // Butternut squash: round bulb below, long neck above, short woody stalk.
  function buildButternut(s: Spec, part: Part) {
    let geo = geoCache.get('butternut');
    if (!geo) {
      const H = s.h, bulb = s.w / 2, neck = bulb * 0.66;
      const pts: THREE.Vector2[] = [];
      const N = 26;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const core = neck + (bulb - neck) * (1 - THREE.MathUtils.smoothstep(t, 0.34, 0.62));
        const bottom = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, t / 0.2), 2)));
        const top = Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.88) / 0.12), 2)), 0.5);
        pts.push(new THREE.Vector2(Math.max(0.0005, core * bottom * top) * (i === 0 || i === N ? 0 : 1), t * H));
      }
      geo = new THREE.LatheGeometry(pts, k.lite ? 12 : 16);
      geoCache.set('butternut', geo);
    }
    const map = skin('#e4b57b', (g, random) => {
      const grad = g.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, '#dcae74'); grad.addColorStop(0.6, '#e8bb82'); grad.addColorStop(1, '#d9a86c');
      g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
      g.globalAlpha = 0.12; g.fillStyle = '#b98a50';
      for (let x = 0; x < 256; x += 256 / 10) g.fillRect(x + random() * 6, 0, 3, 128);
      g.fillStyle = '#a77a45';
      for (let i = 0; i < 260; i++) { g.globalAlpha = 0.1 + random() * 0.2; g.fillRect(random() * 256, random() * 128, 1 + random(), 1 + random()); }
      g.globalAlpha = 1;
    });
    part(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.55, envMap: k.env, envMapIntensity: 0.28 }));
    part(new THREE.CylinderGeometry(0.0075, 0.011, 0.022, 7), k.mat('#8b774a', { roughness: 0.9 }), 0, s.h + 0.008, 0);
  }

  // Carliston pepper: round shoulder at the stalk, long taper to a curved point.
  function buildPepper(s: Spec, part: Part) {
    const L = s.w, R = s.h / 2;
    let geo = geoCache.get('pepper');
    if (!geo) {
      const pts: THREE.Vector2[] = [];
      const N = 22;
      for (let i = 0; i <= N; i++) {
        const t = i / N; // 0 = point, 1 = shoulder
        const shoulder = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.9) / 0.1), 2)));
        const taper = Math.pow(t, 0.62);
        pts.push(new THREE.Vector2(i === 0 || i === N ? 0 : Math.max(0.0008, R * taper * shoulder), t * L));
      }
      geo = new THREE.LatheGeometry(pts, k.lite ? 9 : 12);
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) / L;
        const lobe = 1 + 0.05 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 3) * t;
        // The point hooks sideways (Z), so the pepper never dips below its base.
        p.setXYZ(i, p.getX(i) * lobe, p.getY(i), p.getZ(i) * lobe + 0.022 * Math.pow(1 - t, 2.2));
      }
      geo.rotateZ(-Math.PI / 2);
      geo.translate(-L / 2, R, 0);
      geo.computeVertexNormals(); weld(geo);
      geoCache.set('pepper', geo);
    }
    part(geo, new THREE.MeshStandardMaterial({ color: k.srgb(s.color), roughness: 0.28, envMap: k.env, envMapIntensity: 0.55 }));
    const green = k.mat('#5f8b36', { roughness: 0.7 });
    const calyx = part(new THREE.CylinderGeometry(0.0075, 0.0105, 0.007, 8), green, L / 2 + 0.002, R, 0);
    calyx.rotation.z = Math.PI / 2;
    const stalk = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(L / 2 + 0.004, R, 0), new THREE.Vector3(L / 2 + 0.024, R + 0.01, 0), new THREE.Vector3(L / 2 + 0.03, R - 0.002, 0.012)
    ), 6, 0.0028, 5);
    part(stalk, green, 0, 0, 0, false);
  }

  // Red cabbage: tight head of overlapping leaves with pale veins and a waxy bloom.
  function buildCabbage(s: Spec, part: Part) {
    const r = s.w / 2;
    let geo = geoCache.get('red-cabbage');
    if (!geo) {
      geo = new THREE.SphereGeometry(r, k.lite ? 16 : 22, k.lite ? 12 : 16);
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const theta = Math.acos(Math.max(-1, Math.min(1, y / r))), phi = Math.atan2(z, x);
        // Each wrapping leaf ends in a step: a sawtooth that spirals around the head.
        const turn = (phi / Math.PI) * 1.5 + theta * 0.9;
        const leaf = 1 + 0.035 * (turn - Math.floor(turn)) + 0.012 * Math.sin(phi * 9 + theta * 4);
        p.setXYZ(i, x * leaf, (y * leaf) * (s.h / s.w), z * leaf);
      }
      geo.translate(0, s.h / 2, 0);
      geo.computeVertexNormals(); weld(geo);
      geoCache.set('red-cabbage', geo);
    }
    const map = k.canvasTex(256, 128, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, '#7a3a7e'); grad.addColorStop(0.55, '#6a2c6c'); grad.addColorStop(1, '#4e1f55');
      g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
      const random = rng(717);
      g.lineCap = 'round';
      for (let n = 0; n < 26; n++) {
        // Veins fan out from the stem at the bottom and thin out towards the crown.
        let x = random() * 256, y = 128;
        g.strokeStyle = `rgba(214,178,222,${0.35 + random() * 0.3})`;
        g.lineWidth = 2.6;
        g.beginPath(); g.moveTo(x, y);
        const bend = (random() - 0.5) * 3;
        for (let j = 0; j < 9; j++) {
          x += bend + (random() - 0.5) * 4; y -= 9 + random() * 4;
          g.lineTo(x, y);
          if (j % 3 === 2) { g.stroke(); g.lineWidth *= 0.7; g.beginPath(); g.moveTo(x, y); }
        }
        g.stroke();
      }
      for (let i = 0; i < 500; i++) {
        g.fillStyle = `rgba(200,180,220,${random() * 0.12})`;
        g.fillRect(random() * 256, random() * 128, 2 + random() * 4, 1 + random() * 3);
      }
    });
    part(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.5, envMap: k.env, envMapIntensity: 0.35 }));
    part(new THREE.CylinderGeometry(0.012, 0.015, 0.012, 8), k.mat('#d8d2b4', { roughness: 0.9 }), 0, 0.004, 0, false);
  }

  // "Kök Super Paket": six carrots in a clear film pack, green tie at the end and a label on top.
  function buildCarrotPack(key: string, s: Spec, part: Part) {
    let geo = geoCache.get('carrots');
    if (!geo) {
      const random = rng(1313);
      const list: THREE.BufferGeometry[] = [];
      const orange = new THREE.Color('#ee7414'), deep = new THREE.Color('#c9560c'), top = new THREE.Color('#7a5a20');
      const rows: [number, number, number][] = [[-0.044, 0.02, 0], [0, 0.02, 0], [0.044, 0.02, 0], [-0.022, 0.054, 1], [0.022, 0.054, 1], [0, 0.064, 2]];
      for (const [z, y, layer] of rows) {
        const len = s.w * (0.82 + random() * 0.1), rad = 0.019 + random() * 0.003;
        const pts: THREE.Vector2[] = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14; // 0 = root tip, 1 = crown
          const crown = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.93) / 0.07), 2)));
          pts.push(new THREE.Vector2(i === 0 || i === 14 ? 0 : Math.max(0.001, rad * Math.pow(t, 0.55) * crown), t * len));
        }
        const c = new THREE.LatheGeometry(pts, k.lite ? 7 : 9).toNonIndexed();
        c.deleteAttribute('uv');
        const p = c.attributes.position as THREE.BufferAttribute;
        const col = new Float32Array(p.count * 3), tint = new THREE.Color();
        for (let i = 0; i < p.count; i++) {
          const t = p.getY(i) / len;
          // Fine growth rings, and a darker cut crown.
          tint.copy(orange).lerp(deep, 0.35 * Math.pow(Math.abs(Math.sin(t * 60)), 8) + (1 - t) * 0.2);
          if (t > 0.985) tint.copy(top);
          tint.convertSRGBToLinear();
          col.set([tint.r, tint.g, tint.b], i * 3);
        }
        c.setAttribute('color', new THREE.BufferAttribute(col, 3));
        c.rotateZ(layer % 2 ? Math.PI / 2 : -Math.PI / 2);
        c.rotateY((random() - 0.5) * 0.12);
        c.translate(layer % 2 ? len / 2 - 0.005 : -len / 2 + 0.005, y, z);
        c.computeVertexNormals();
        list.push(c);
      }
      geo = mergeGeos(list);
      geoCache.set('carrots', geo);
    }
    part(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMap: k.env, envMapIntensity: 0.25 }));
    // Clear film: a softly rounded pillow around the carrots.
    let film = geoCache.get('carrot-film');
    if (!film) {
      film = new THREE.SphereGeometry(1, 16, 10);
      const p = film.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const shape = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.35);
        p.setXYZ(i, shape(p.getX(i)) * s.w * 0.52, (shape(p.getY(i)) * 0.5 + 0.5) * s.h * 1.15, shape(p.getZ(i)) * s.d * 0.52);
      }
      film.computeVertexNormals();
      geoCache.set('carrot-film', film);
    }
    part(film, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.08, envMap: k.env, envMapIntensity: 1.1, depthWrite: false }), 0, 0, 0, false);
    const tie = part(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 10), k.mat('#3f8a35', { roughness: 0.5 }), s.w * 0.5, s.h * 0.55, 0, false);
    tie.rotation.z = Math.PI / 2;
    // Label lies on top of the pack; the photo is filled in when the shopper comes close.
    const W = 256, H = 128;
    const label = new THREE.MeshStandardMaterial({
      roughness: 0.4, envMap: k.env, envMapIntensity: 0.3,
      map: labelTex(W, H, key, s, (g, a) => {
        g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#d71920'; g.fillRect(0, 0, W, 22);
        g.fillStyle = '#fff'; g.font = `800 15px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
        g.fillText('MEGASTORE', 10, 12);
        g.fillStyle = '#ee7414'; g.fillRect(0, H - 14, W, 14);
        g.fillStyle = '#221716'; g.font = `800 26px ${FONT}`;
        g.fillText('Kök', 12, 52, 120);
        g.font = `700 16px ${FONT}`; g.fillText('Super Paket', 12, 78, 120);
        g.fillStyle = '#d71920'; g.font = `800 18px ${FONT}`; g.fillText(s.size ?? '1 kq', 12, 100);
        if (a.img && a.crop) {
          const [sx, sy, sw, sh] = a.crop, f = Math.min(110 / sw, 90 / sh);
          g.drawImage(a.img, sx, sy, sw, sh, 196 - sw * f / 2, 68 - sh * f / 2, sw * f, sh * f);
        }
      }),
    });
    const plane = part(new THREE.PlaneGeometry(0.1, 0.05).rotateX(-Math.PI / 2), label, -0.02, s.h * 1.15 + 0.001, 0, false);
    plane.rotation.y = 0.04;
  }

  const mergeGeos = (list: THREE.BufferGeometry[], uv = false) => {
    // yalnız position + normal + color (+ uv) qalır; həndəsələr indekssiz olmalıdır
    const out = new THREE.BufferGeometry();
    const attrs: [string, number][] = [['position', 3], ['normal', 3], ['color', 3]];
    if (uv) attrs.push(['uv', 2]);
    attrs.forEach(([n, size]) => {
      const arrs = list.map((g) => g.attributes[n].array as Float32Array);
      const len = arrs.reduce((t, a) => t + a.length, 0);
      const buf = new Float32Array(len);
      let o = 0;
      arrs.forEach((a) => { buf.set(a, o); o += a.length; });
      out.setAttribute(n, new THREE.BufferAttribute(buf, size));
    });
    return out;
  };

  /** Paints every vertex of a non-indexed geometry with one colour. */
  function paint(geo: THREE.BufferGeometry, color: (x: number, y: number, z: number) => THREE.Color) {
    const p = geo.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const c = color(p.getX(i), p.getY(i), p.getZ(i));
      col.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  }

  // Broccoli head: short pale stalk that branches into a rounded crown of florets.
  // Each floret is a cluster of small domes; crevices are darkened like ambient occlusion.
  function buildBroccoli(s: Spec, part: Part) {
    let crown = geoCache.get('broccoli-crown'), stalk = geoCache.get('broccoli-stalk');
    if (!crown || !stalk) {
      const random = rng(2027);
      const up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion();
      const c = new THREE.Color();
      const top = new THREE.Color('#3f7d2f'), side = new THREE.Color('#5c9a3c'), under = new THREE.Color('#9cc16b'), shadow = new THREE.Color('#1d4419');
      const center = new THREE.Vector3(0, s.h * 0.6, 0), dome = s.w * 0.27;
      const spots: { p: THREE.Vector3; r: number; n: THREE.Vector3 }[] = [];
      const ring = (count: number, polar: number, offset: number, size: number) => {
        for (let i = 0; i < count; i++) {
          const a = offset + (i / count) * Math.PI * 2 + (random() - 0.5) * 0.35;
          const t = polar + (random() - 0.5) * 0.14;
          const n = new THREE.Vector3(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a));
          spots.push({ p: n.clone().multiplyScalar(dome).add(center), r: s.w * (size + random() * 0.035), n });
        }
      };
      ring(1, 0, 0, 0.17);
      ring(5, 0.66, 0.4, 0.165);
      ring(9, 1.2, 0, 0.15);
      const florets: THREE.BufferGeometry[] = [];
      const seg = k.lite ? [12, 9] : [16, 11];
      const v = new THREE.Vector3(), w = new THREE.Vector3();
      for (const { p, r, n } of spots) {
        // Sub-domes sit on the outward-facing half of the floret.
        const bumps: THREE.Vector3[] = [];
        for (let i = 0; i < 9; i++) {
          bumps.push(new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(1.5).add(n).normalize());
        }
        q.setFromUnitVectors(up, n);
        const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
        const pos = g.attributes.position as THREE.BufferAttribute;
        const lift = new Float32Array(pos.count);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i);
          let best = 0;
          for (const b of bumps) best = Math.max(best, Math.exp(-(1 - v.dot(b)) / 0.045));
          lift[i] = best;
          const facing = v.dot(n);
          // Squash the inner side so florets pack together, swell the sub-domes outward.
          const scale = r * (0.86 + 0.2 * best) * (facing < 0 ? 0.62 + 0.38 * (1 + facing) : 1);
          v.multiplyScalar(scale);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
        g.computeVertexNormals(); weld(g);
        g.translate(p.x, p.y, p.z);
        const flat = g.toNonIndexed();
        const lifted = new Float32Array(flat.attributes.position.count);
        const index = g.index!.array;
        for (let i = 0; i < index.length; i++) lifted[i] = lift[index[i]];
        let vertex = 0;
        paint(flat, (x, y, z) => {
          const l = lifted[vertex++];
          w.set(x, y, z);
          const height = THREE.MathUtils.clamp((y - center.y + dome * 0.4) / (dome * 1.5), 0, 1);
          // Darken where this floret tucks under a neighbour.
          let occluded = 0;
          for (const o of spots) {
            if (o.p === p) continue;
            const d = w.distanceTo(o.p) / o.r;
            if (d < 1.25) occluded = Math.max(occluded, (1.25 - d) / 0.5);
          }
          c.copy(under).lerp(side, Math.min(1, height * 2)).lerp(top, Math.max(0, height * 1.4 - 0.4));
          c.offsetHSL((random() - 0.5) * 0.02, 0, (random() - 0.5) * 0.04);
          c.lerp(shadow, Math.min(0.75, (1 - l) * 0.45 + occluded * 0.6));
          return c.convertSRGBToLinear();
        });
        g.dispose();
        florets.push(flat);
      }
      crown = mergeGeos(florets, true);
      // Stalk and the branches feeding each floret; normals stay smooth.
      const pale = new THREE.Color('#a9c77a'), cut = new THREE.Color('#dfe8bf');
      const parts: THREE.BufferGeometry[] = [];
      const trunkTop = s.h * 0.36;
      const trunk = new THREE.CylinderGeometry(s.w * 0.15, s.w * 0.17, trunkTop, 14, 1);
      trunk.translate(0, trunkTop / 2, 0);
      parts.push(trunk.toNonIndexed());
      for (const { p } of spots) {
        const from = new THREE.Vector3((p.x - center.x) * 0.15, trunkTop * 0.9, (p.z - center.z) * 0.15);
        const to = p.clone().lerp(center, 0.3);
        const dir = to.clone().sub(from), len = dir.length();
        const b = new THREE.CylinderGeometry(s.w * 0.05, s.w * 0.075, len, 8, 1, true);
        q.setFromUnitVectors(up, dir.normalize());
        b.applyMatrix4(m.compose(from.clone().lerp(to, 0.5), q, new THREE.Vector3(1, 1, 1)));
        parts.push(b.toNonIndexed());
      }
      for (const g of parts) {
        g.deleteAttribute('uv');
        paint(g, (_x, y) => c.copy(cut).lerp(pale, THREE.MathUtils.clamp(y / (s.h * 0.25), 0, 1)).convertSRGBToLinear());
      }
      stalk = mergeGeos(parts);
      geoCache.set('broccoli-crown', crown);
      geoCache.set('broccoli-stalk', stalk);
    }
    // Bud grain: used as colour and as a bump map so the buds catch the light.
    let buds = backTexCache.get('broccoli-buds');
    if (!buds) {
      buds = k.canvasTex(256, 128, (g) => {
        g.fillStyle = '#5a6a50'; g.fillRect(0, 0, 256, 128);
        const random = rng(88);
        for (let i = 0; i < 2600; i++) {
          const cx = random() * 256, cy = random() * 128, r = 1.6 + random() * 1.6;
          const grad = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0.1, cx, cy, r);
          grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.55, '#d4dcc8'); grad.addColorStop(1, 'rgba(90,106,80,0)');
          g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
        }
      });
      buds.wrapS = buds.wrapT = THREE.RepeatWrapping;
      buds.repeat.set(2, 2);
      backTexCache.set('broccoli-buds', buds);
    }
    part(stalk, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, envMap: k.env, envMapIntensity: 0.3 }));
    part(crown, new THREE.MeshStandardMaterial({ vertexColors: true, map: buds, bumpMap: buds, bumpScale: 0.9, roughness: 0.85, envMap: k.env, envMapIntensity: 0.15 }));
  }

  /** Lathe and sphere seams duplicate vertices; average their normals so no crease line shows. */
  function weld(geo: THREE.BufferGeometry) {
    const p = geo.attributes.position as THREE.BufferAttribute, n = geo.attributes.normal as THREE.BufferAttribute;
    const groups = new Map<string, number[]>();
    for (let i = 0; i < p.count; i++) {
      const key = `${Math.round(p.getX(i) * 1e5)},${Math.round(p.getY(i) * 1e5)},${Math.round(p.getZ(i) * 1e5)}`;
      const list = groups.get(key);
      if (list) list.push(i); else groups.set(key, [i]);
    }
    const sum = new THREE.Vector3();
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      sum.set(0, 0, 0);
      for (const i of list) sum.add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)));
      sum.normalize();
      for (const i of list) n.setXYZ(i, sum.x, sum.y, sum.z);
    }
    n.needsUpdate = true;
  }

  // A hand of six bananas: five-sided curved fingers in two rows, fanning out from a woody
  // crown. Neck greenish, tip dark, peel yellow with sugar spots and a few bruise streaks.
  function buildBananas(part: Part) {
    let geo = geoCache.get('banana');
    if (!geo) {
      const pos: number[] = [], uv: number[] = [], index: number[] = [];
      const along = k.lite ? 16 : 26, around = k.lite ? 10 : 15;
      const finger = (curve: THREE.Curve<THREE.Vector3>, R: number, twist: number) => {
        const frames = curve.computeFrenetFrames(along, false);
        const start = pos.length / 3;
        const pt = new THREE.Vector3(), off = new THREE.Vector3();
        for (let i = 0; i <= along; i++) {
          const t = i / along;
          curve.getPointAt(t, pt);
          const neck = 0.34 + 0.66 * THREE.MathUtils.smoothstep(t, 0, 0.16);
          const tip = t > 0.82 ? Math.pow(1 - THREE.MathUtils.smoothstep(t, 0.82, 1), 0.55) * 0.88 + 0.12 : 1;
          const r = R * neck * tip * (1 + 0.04 * Math.sin(t * Math.PI));
          // Flat faces with rounded edges: blend a circle towards a pentagon, most mid-finger.
          const edge = 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.1));
          for (let j = 0; j <= around; j++) {
            const a = (j / around) * Math.PI * 2 + twist;
            const sector = Math.PI * 2 / 5;
            const pent = Math.cos(Math.PI / 5) / Math.cos(((a % sector) + sector) % sector - Math.PI / 5);
            const rr = r * (1 + (pent - 1) * edge);
            off.copy(frames.normals[i]).multiplyScalar(Math.cos(a) * rr).addScaledVector(frames.binormals[i], Math.sin(a) * rr);
            pos.push(pt.x + off.x, pt.y + off.y, pt.z + off.z);
            uv.push(j / around, t);
          }
        }
        for (let i = 0; i < along; i++) {
          for (let j = 0; j < around; j++) {
            const a = start + i * (around + 1) + j, b = a + around + 1;
            index.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      };
      const V = THREE.Vector3;
      // [z fan offset, row height, length scale]
      const hand: [number, number, number][] = [
        [-0.052, 0, 0.96], [0, 0, 1], [0.052, 0, 0.97],
        [-0.028, 0.034, 1.02], [0.026, 0.034, 1.04], [0.002, 0.062, 0.9],
      ];
      hand.forEach(([z, y, len], n) => {
        const R = 0.0175;
        const x0 = -0.165, x1 = x0 + 0.33 * len;
        const curve = new THREE.CubicBezierCurve3(
          new V(x0, 0.06 + y * 0.6, z * 0.25),
          new V(x0 + 0.07, 0.022 + y, z * 0.9),
          new V(x1 - 0.12, 0.018 + y, z * 1.12),
          new V(x1, 0.07 + y + 0.012 * (n % 2), z * 1.2),
        );
        finger(curve, R, n * 0.4);
      });
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(index);
      geo.computeVertexNormals();
      weld(geo);
      geoCache.set('banana', geo);
    }
    let peel = backTexCache.get('banana-peel');
    if (!peel) {
      // u = around the finger (x), v = neck (bottom) to tip (top).
      peel = k.canvasTex(256, 512, (g) => {
        const grad = g.createLinearGradient(0, 512, 0, 0);
        grad.addColorStop(0, '#7f7a35'); grad.addColorStop(0.07, '#b9b04a'); grad.addColorStop(0.16, '#ecd162');
        grad.addColorStop(0.85, '#f1d46a'); grad.addColorStop(0.94, '#d3b04e'); grad.addColorStop(0.975, '#6b4a22'); grad.addColorStop(1, '#2e2012');
        g.fillStyle = grad; g.fillRect(0, 0, 256, 512);
        const random = rng(5151);
        // Ridges between the faces.
        for (let k5 = 0; k5 < 5; k5++) {
          const x = (k5 / 5) * 256;
          g.fillStyle = 'rgba(150,130,40,.28)'; g.fillRect(x - 2, 30, 4, 450);
          g.fillStyle = 'rgba(255,245,190,.25)'; g.fillRect(x + 6, 40, 10, 430);
        }
        // Long faint fibres.
        for (let i = 0; i < 90; i++) {
          const x = random() * 256;
          g.strokeStyle = `rgba(170,140,60,${0.06 + random() * 0.08})`; g.lineWidth = 1;
          g.beginPath(); g.moveTo(x, 40 + random() * 60); g.lineTo(x + (random() - 0.5) * 4, 400 + random() * 60); g.stroke();
        }
        // Sugar spots and bruise streaks like a ripe hand.
        for (let i = 0; i < 70; i++) {
          g.fillStyle = `rgba(110,70,30,${0.25 + random() * 0.4})`;
          g.beginPath(); g.ellipse(random() * 256, 60 + random() * 400, 0.8 + random() * 2, 1 + random() * 3, 0, 0, 7); g.fill();
        }
        for (let i = 0; i < 9; i++) {
          const x = random() * 256, y = 80 + random() * 340;
          g.strokeStyle = `rgba(120,70,35,${0.25 + random() * 0.3})`; g.lineWidth = 2 + random() * 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (random() - 0.5) * 10, y + 15, x + (random() - 0.5) * 8, y + 20 + random() * 40); g.stroke();
        }
      });
      backTexCache.set('banana-peel', peel);
    }
    part(geo, new THREE.MeshStandardMaterial({ map: peel, roughness: 0.46, envMap: k.env, envMapIntensity: 0.32 }));
    // Woody crown where the necks join, with a darker cut end.
    const wood = k.mat('#6d5432', { roughness: 0.95 });
    const crown = part(new THREE.CylinderGeometry(0.017, 0.022, 0.045, 9), wood, -0.18, 0.068, 0);
    crown.rotation.z = Math.PI / 2 - 0.35;
    const cut = part(new THREE.CylinderGeometry(0.0172, 0.0172, 0.002, 9), k.mat('#3d2c18', { roughness: 1 }), -0.2, 0.076, 0, false);
    cut.rotation.z = Math.PI / 2 - 0.35;
  }

  // Citrus: round, slightly flattened fruit with a pitted peel, a small stem button on top
  // and a navel underneath. Replaces the tinted lemon scan, whose pointed ends read as onions.
  const CITRUS: Record<string, { peel: string; shade: string; flat: number; blush?: string }> = {
    orange: { peel: '#f4891a', shade: '#e06d0d', flat: 0.94 },
    'orange-turkey': { peel: '#f27d14', shade: '#d9600a', flat: 0.92 },
    mandarin: { peel: '#f46f0e', shade: '#d85808', flat: 0.8 },
    grapefruit: { peel: '#f7a043', shade: '#ea8230', flat: 0.93, blush: '#e2523c' },
  };
  // The peel is built on a "cube sphere": six curved patches with their own UVs, so the pore
  // texture keeps one even size everywhere (a UV sphere pinches it into stars at the poles,
  // which is exactly what shows when the fruit is turned in the hand). Colour lives in the
  // vertices, computed on the surface in 3D, and the map only adds the oil-gland pits.
  function buildCitrus(key: string, s: Spec, part: Part) {
    const look = CITRUS[key];
    let geo = geoCache.get('citrus:' + key);
    if (!geo) {
      const n = k.lite ? 9 : 18;
      geo = new THREE.BoxGeometry(2, 2, 2, n, n, n);
      const p = geo.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
      const seed = key.length * 1.7;
      const peel = linear(look.peel), shade = linear(look.shade), light = linear('#ffbe5a'), deep = linear('#c85a0a');
      const blush = look.blush ? linear(look.blush) : null, stem = linear('#8a7a30'), scar = linear('#9a6a2a');
      const random = rng(key.length * 97);
      const dir = () => new THREE.Vector3(random() * 2 - 1, (random() * 2 - 1) * 0.7, random() * 2 - 1).normalize();
      const spots = Array.from({ length: 14 }, () => ({ d: dir(), w: 0.06 + random() * 0.1, c: random() < 0.5 ? light : deep, r: 0.12 + random() * 0.2 }));
      const flushes = blush ? Array.from({ length: 4 }, () => ({ d: dir(), w: 0.4 + random() * 0.2, r: 0.3 + random() * 0.25 })) : [];
      const col = new Float32Array(p.count * 3), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        // Equal-angle cube to sphere: texels stay nearly the same size across each patch.
        v.set(Math.tan(v.x * Math.PI / 4), Math.tan(v.y * Math.PI / 4), Math.tan(v.z * Math.PI / 4)).normalize();
        c.copy(peel).lerp(shade, Math.min(1, Math.max(0, (Math.abs(v.y) - 0.6) / 0.4)) * 0.9);
        for (const sp of spots) c.lerp(sp.c, sp.w * Math.exp(-(1 - v.dot(sp.d)) / sp.r));
        for (const fl of flushes) c.lerp(blush!, fl.w * Math.exp(-(1 - v.dot(fl.d)) / fl.r));
        if (v.y > 0.965) c.lerp(stem, Math.min(1, (v.y - 0.965) / 0.03) * 0.6);
        if (v.y < -0.99) c.lerp(scar, Math.min(1, (-v.y - 0.99) / 0.008) * 0.7);
        col.set([c.r, c.g, c.b], i * 3);
        // Gentle irregularity; mandarins get soft segment ridges; a shallow dip round the stem.
        const lump = 1 + 0.018 * Math.sin(v.x * 3 + seed) * Math.cos(v.z * 2.6) + (key === 'mandarin' ? 0.02 * Math.cos(Math.atan2(v.z, v.x) * 10) * (1 - Math.abs(v.y)) : 0);
        const top = v.y > 0 ? 1 - 0.06 * Math.pow(v.y, 6) : 1;
        const dip = v.y > 0.94 ? (v.y - 0.94) * 0.5 : v.y < -0.97 ? (v.y + 0.97) * 0.4 : 0;
        p.setXYZ(i, v.x * (s.w / 2) * lump * top, (v.y - dip) * (s.h / 2) * look.flat * lump, v.z * (s.d / 2) * lump * top);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.translate(0, (s.h / 2) * look.flat, 0);
      geo.computeVertexNormals();
      weld(geo);
      geoCache.set('citrus:' + key, geo);
    }
    let pores = backTexCache.get('citrus-peel2');
    if (!pores) {
      // One patch = a quarter of the fruit's girth: pits of about 0.5-1 mm, a little darker
      // than the peel, drawn wrapped so neighbouring patches meet without a seam.
      pores = k.canvasTex(512, 512, (g) => {
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 512);
        const random = rng(404);
        for (let i = 0; i < 9000; i++) {
          const x = random() * 512, y = random() * 512, r = 1.3 + random() * 1.2, depth = 0.1 + random() * 0.14;
          for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
            const px = x + dx, py = y + dy;
            if (px < -r || px > 512 + r || py < -r || py > 512 + r) continue;
            const pit = g.createRadialGradient(px, py, 0, px, py, r);
            pit.addColorStop(0, `rgba(200,120,50,${depth})`); pit.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = pit; g.fillRect(px - r, py - r, r * 2, r * 2);
          }
        }
      });
      backTexCache.set('citrus-peel2', pores);
    }
    part(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: pores, bumpMap: pores, bumpScale: 0.024, roughness: 0.33, envMap: k.env, envMapIntensity: 0.45 }));
    const top = s.h * look.flat - s.h * look.flat * 0.006;
    // Stem button sitting in its dip, with the dried five-point calyx star around it.
    part(new THREE.CylinderGeometry(s.w * 0.022, s.w * 0.03, 0.0035, 10), k.mat('#5e5a2c', { roughness: 0.8 }), 0, top + 0.0008, 0, false);
    let star = geoCache.get('citrus-star');
    if (!star) {
      const shape = new THREE.Shape();
      for (let i = 0; i <= 10; i++) {
        const ang = (i / 10) * Math.PI * 2, r = i % 2 ? 0.45 : 1;
        if (i === 0) shape.moveTo(Math.cos(ang) * r, Math.sin(ang) * r); else shape.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      star = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
      geoCache.set('citrus-star', star);
    }
    const calyx = part(star, k.mat('#7d6f38', { roughness: 0.85, side: THREE.DoubleSide }), 0, top + 0.0002, 0, false);
    calyx.scale.setScalar(s.w * 0.06);
    calyx.rotation.y = 0.3;
  }

  const linear = (hex: string) => new THREE.Color(hex).convertSRGBToLinear();

  // "Şişburun" persimmon: glossy orange-red fruit, broad shoulders tapering to a blunt point,
  // four faint lobes, and a flat four-sepal calyx (green going brown at the edges) on top.
  function buildPersimmon(s: Spec, part: Part) {
    const R = s.w / 2;
    let body = geoCache.get('persimmon'), calyx = geoCache.get('persimmon-calyx');
    if (!body || !calyx) {
      body = new THREE.SphereGeometry(1, k.lite ? 16 : 28, k.lite ? 12 : 20);
      const p = body.attributes.position as THREE.BufferAttribute;
      const deep = linear('#d9500a'), mid = linear('#ef6812'), light = linear('#f58a2c');
      const col = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = (y + 1) / 2;
        const taper = 1 - 0.32 * Math.pow(Math.max(0, -y), 1.3);
        const lobe = 1 + 0.035 * Math.cos(a * 4 + 0.4) * Math.sin(Math.PI * t);
        let yy = y > 0 ? y * 0.78 : y * 1.05;
        if (y > 0.86) yy -= (y - 0.86) * 0.35;
        const k2 = taper * lobe;
        p.setXYZ(i, x * R * k2, ((yy + 1.05) / 1.83) * s.h, z * (s.d / 2) * k2);
        // Deeper colour round the calyx and in the lobe creases, lighter towards the tip.
        const c = mid.clone().lerp(deep, Math.max(0, y - 0.35) * 0.9 + Math.max(0, -Math.cos(a * 4 + 0.4)) * 0.25)
          .lerp(light, Math.max(0, -y - 0.3) * 0.6 + 0.12 * Math.sin(a * 3 + y * 4));
        col.set([c.r, c.g, c.b], i * 3);
      }
      body.setAttribute('color', new THREE.BufferAttribute(col, 3));
      body.computeVertexNormals(); weld(body);
      geoCache.set('persimmon', body);

      const green = linear('#7f8d46'), olive = linear('#9a9a4f'), brown = linear('#6a5538');
      const sepals: THREE.BufferGeometry[] = [];
      const L = R * 0.56, W = R * 0.3;
      for (let j = 0; j < 4; j++) {
        const sp = new THREE.PlaneGeometry(1, 1, 6, 6);
        const q = sp.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < q.count; i++) {
          const u = q.getX(i) + 0.5, v = q.getY(i) * 2;
          const width = W * Math.pow(Math.sin(Math.PI * (0.18 + 0.72 * u)), 0.55) * (1 + 0.25 * u);
          const r = R * 0.1 + u * L, w = v * width;
          // Drapes over the shoulder, edges curl up a little and ripple.
          const y = -0.0068 * u * u + 0.0016 * v * v * u + 0.0009 * Math.sin(u * 9 + v * 3) * Math.abs(v) + 0.0008;
          const ang = j * Math.PI / 2 + 0.25 + (j % 2 ? 0.08 : -0.05);
          q.setXYZ(i, Math.cos(ang) * r - Math.sin(ang) * w, y, Math.sin(ang) * r + Math.cos(ang) * w);
        }
        const g = sp.toNonIndexed(); g.deleteAttribute('uv'); g.computeVertexNormals();
        sepals.push(paint(g, (x, _y, z) => {
          const d = Math.hypot(x, z) / (R * 0.66);
          return green.clone().lerp(olive, 0.4 * Math.max(0, 0.5 - d)).lerp(brown, Math.min(1, Math.max(0, d - 0.45) * 1.6));
        }));
      }
      calyx = mergeGeos(sepals);
      geoCache.set('persimmon-calyx', calyx);
    }
    part(body, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.27, envMap: k.env, envMapIntensity: 0.55 }));
    const top = s.h - 0.0012;
    part(calyx, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.78, envMap: k.env, envMapIntensity: 0.2 }), 0, top, 0, false);
    part(new THREE.CylinderGeometry(R * 0.15, R * 0.17, 0.0025, 10), k.mat('#a2954a', { roughness: 0.8 }), 0, top + 0.001, 0, false);
    part(new THREE.CylinderGeometry(R * 0.045, R * 0.06, 0.007, 6), k.mat('#4d3b24', { roughness: 0.9 }), 0, top + 0.004, 0, false);
  }

  // Husked coconut: brown egg with three faint ridges, covered in coarse fibres that converge
  // on a ragged tuft at the top; a few loose strands stick out of the husk.
  function buildCoconut(s: Spec, part: Part) {
    let body = geoCache.get('coconut'), hair = geoCache.get('coconut-hair');
    if (!body || !hair) {
      body = new THREE.SphereGeometry(1, k.lite ? 16 : 28, k.lite ? 12 : 20);
      const p = body.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
        const ridge = 1 + 0.028 * Math.pow(Math.abs(Math.cos(a * 1.5)), 6) * (1 - Math.abs(y));
        const point = y > 0.55 ? 1 - 0.3 * Math.pow((y - 0.55) / 0.45, 1.6) : 1;
        const lump = 1 + 0.015 * Math.sin(x * 5 + 1) * Math.sin(z * 4 + y * 3);
        const k2 = ridge * point * lump;
        p.setXYZ(i, x * (s.w / 2) * k2, (y * (y > 0 ? 1.06 : 0.94) * 0.5 + 0.47) * s.h, z * (s.d / 2) * k2);
      }
      body.computeVertexNormals(); weld(body);
      geoCache.set('coconut', body);

      const random = rng(6113);
      const tones = ['#5a3a20', '#7a5130', '#946640', '#b0824f', '#6b4527'].map(linear);
      const strands: THREE.BufferGeometry[] = [];
      const count = k.lite ? 10 : 34;
      for (let i = 0; i < count; i++) {
        const tuft = i < count * 0.45;
        const a = random() * Math.PI * 2;
        const lat = tuft ? 0.9 + random() * 0.08 : -0.2 + random() * 0.95;
        const cy = Math.sqrt(1 - lat * lat);
        const n = new THREE.Vector3(Math.cos(a) * cy, lat, Math.sin(a) * cy);
        const start = new THREE.Vector3(n.x * s.w * 0.47 * (tuft ? 0.75 : 1), (lat * 0.5 + 0.47) * s.h * (tuft ? 0.99 : 1), n.z * s.d * 0.47 * (tuft ? 0.75 : 1));
        const len = tuft ? 0.014 + random() * 0.02 : 0.008 + random() * 0.014;
        // Tuft strands rise and splay; loose ones lie along the husk, lifting at the free end.
        const dir = tuft ? new THREE.Vector3(n.x * 0.8, 1, n.z * 0.8).normalize() : new THREE.Vector3(-n.y * Math.cos(a), cy, -n.y * Math.sin(a)).normalize().add(n.clone().multiplyScalar(0.35)).normalize();
        const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar((random() - 0.5) * len * 0.8);
        const curve = new THREE.CubicBezierCurve3(start, start.clone().addScaledVector(dir, len * 0.35),
          start.clone().addScaledVector(dir, len * 0.7).add(side), start.clone().addScaledVector(dir, len).add(side).addScaledVector(n, len * (tuft ? 0.3 : 0.25)));
        const g = new THREE.TubeGeometry(curve, 4, 0.0005 + random() * 0.0005, 3, false).toNonIndexed();
        g.deleteAttribute('uv');
        const tone = tones[Math.floor(random() * tones.length)];
        strands.push(paint(g, () => tone));
      }
      hair = mergeGeos(strands);
      geoCache.set('coconut-hair', hair);
    }
    let husk = backTexCache.get('coconut-husk');
    if (!husk) {
      // Coarse fibres running from the base to the tip (along v), in several browns.
      husk = k.canvasTex(512, 512, (g) => {
        g.fillStyle = '#7b5131'; g.fillRect(0, 0, 512, 512);
        const random = rng(8821), tones = ['#4f321c', '#6b4527', '#8a5e37', '#a7794a', '#c29466', '#5e3d22'];
        for (let i = 0; i < 5200; i++) {
          const x = random() * 512, y = random() * 512, len = 10 + random() * 46, tilt = (random() - 0.5) * 0.7;
          g.globalAlpha = 0.35 + random() * 0.5;
          g.strokeStyle = tones[Math.floor(random() * tones.length)];
          g.lineWidth = 0.6 + random() * 1.6;
          g.beginPath(); g.moveTo(x, y);
          g.quadraticCurveTo(x + tilt * len * 0.5 + (random() - 0.5) * 4, y + len * 0.5, x + tilt * len, y + len);
          g.stroke();
        }
        g.globalAlpha = 1;
      });
      husk.wrapS = husk.wrapT = THREE.RepeatWrapping;
      husk.repeat.set(2, 1);
      backTexCache.set('coconut-husk', husk);
    }
    part(body, new THREE.MeshStandardMaterial({ map: husk, bumpMap: husk, bumpScale: 0.18, roughness: 0.95, envMap: k.env, envMapIntensity: 0.15 }));
    part(hair, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMap: k.env, envMapIntensity: 0.1 }));
  }

  // Tovuz potato: lumpy oval tuber, one end fuller, shallow eyes, pale yellow-beige skin.
  // Colour variation, soil and eyes are computed on the surface itself (vertex colours), so
  // nothing pinches into star shapes at the sphere's poles; the map only adds tiny freckles.
  function buildPotato(s: Spec, part: Part) {
    let geo = geoCache.get('potato');
    if (!geo) {
      geo = new THREE.SphereGeometry(1, k.lite ? 16 : 26, k.lite ? 12 : 18);
      const random = rng(7717);
      const eyes = Array.from({ length: 8 }, () => new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize());
      const p = geo.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
      const col = new Float32Array(p.count * 3);
      const skin = new THREE.Color('#d8b77c'), light = new THREE.Color('#e6cb95'), soil = new THREE.Color('#a8865c'), eye = new THREE.Color('#9a7547'), c = new THREE.Color();
      const noise = (x: number, y: number, z: number) =>
        Math.sin(x * 3.1 + y * 1.3 + 0.4) * Math.sin(y * 2.7 - z * 1.9 + 1.2) * Math.sin(z * 3.4 + x * 1.1 + 2.1);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        let pit = 0;
        for (const e of eyes) pit = Math.max(pit, Math.exp(-(1 - v.dot(e)) / 0.006));
        const lump = 1 + 0.055 * Math.sin(v.x * 2.8 + 0.6) * Math.cos(v.z * 2.3 + 1) + 0.035 * Math.sin(v.y * 3.6 + v.x * 1.7) - 0.035 * pit;
        const swell = 1 + 0.08 * v.x;
        p.setXYZ(i, v.x * s.w * 0.5 * lump, v.y * s.h * 0.5 * lump * swell, v.z * s.d * 0.5 * lump * swell);
        const tone = noise(v.x, v.y, v.z), dirt = Math.max(0, noise(v.x * 2.2 + 3, v.y * 2.2, v.z * 2.2 - 1) - 0.25);
        c.copy(skin).lerp(light, Math.max(0, tone) * 0.7).lerp(soil, dirt * 0.9 + Math.max(0, -tone) * 0.15).lerp(eye, pit * 0.75).convertSRGBToLinear();
        col.set([c.r, c.g, c.b], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.translate(0, s.h / 2, 0);
      geo.computeVertexNormals();
      weld(geo);
      geoCache.set('potato', geo);
    }
    const map = k.canvasTex(256, 256, (g) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
      const random = rng(4040);
      for (let i = 0; i < 520; i++) {
        g.fillStyle = `rgba(120,85,45,${0.25 + random() * 0.4})`;
        g.beginPath(); g.arc(random() * 256, 20 + random() * 216, 0.4 + random() * 0.7, 0, 7); g.fill();
      }
    });
    const bump = k.canvasTex(256, 256, (g) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
      const random = rng(55);
      for (let i = 0; i < 2400; i++) {
        g.fillStyle = random() < 0.5 ? `rgba(90,90,90,${random() * 0.35})` : `rgba(170,170,170,${random() * 0.3})`;
        g.beginPath(); g.arc(random() * 256, random() * 256, 0.5 + random() * 1.2, 0, 7); g.fill();
      }
    }, false);
    part(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map, bumpMap: bump, bumpScale: 0.06, roughness: 0.82, envMap: k.env, envMapIntensity: 0.14 }));
  }

  // Red (sweet-type) potato: plump spindle, blunt at one end and drawn into a short root at the
  // other, gently bent and knobbly. Dusty red-purple skin with fine scars and soil. Length along X.
  function buildRedPotato(s: Spec, part: Part) {
    const L = s.w, R = s.h / 2;
    let geo = geoCache.get('potato-red');
    if (!geo) {
      const pts: THREE.Vector2[] = [];
      const N = 26;
      for (let i = 0; i <= N; i++) {
        const t = i / N; // 0 = root end, 1 = stem end
        const body = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.78)), 0.5);
        const knob = 1 + 0.06 * Math.sin(t * 13 + 0.7) + 0.03 * Math.sin(t * 29 + 2);
        pts.push(new THREE.Vector2(i === 0 || i === N ? 0 : Math.max(R * 0.1, R * body * knob), t * L));
      }
      geo = new THREE.LatheGeometry(pts, k.lite ? 12 : 18);
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = p.getY(i), t = y / L;
        const a = Math.atan2(z, x);
        // Irregular but round cross-section, and a soft bend so the pile doesn't line up.
        const lump = 1 + 0.05 * Math.cos(a * 2 + t * 4) + 0.035 * Math.cos(a * 3 - t * 6 + 1) + 0.02 * Math.sin(a * 5 + t * 11);
        p.setXYZ(i, x * lump, y, z * lump + 0.014 * Math.sin(Math.PI * t));
      }
      geo.rotateZ(-Math.PI / 2);
      geo.translate(-L / 2, R, 0);
      geo.computeVertexNormals();
      weld(geo);
      geoCache.set('potato-red', geo);
    }
    // Colour: u = around the tuber (canvas x), v = along it (canvas y).
    const map = k.canvasTex(256, 256, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#87403d'); grad.addColorStop(0.25, '#a24f46'); grad.addColorStop(0.6, '#a9574b'); grad.addColorStop(1, '#8a423e');
      g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
      const random = rng(919);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = `rgba(${random() < 0.5 ? '190,110,100' : '120,50,55'},${0.08 + random() * 0.12})`;
        g.beginPath(); g.ellipse(random() * 256, random() * 256, 8 + random() * 22, 6 + random() * 30, random() * 3, 0, 7); g.fill();
      }
      for (let i = 0; i < 160; i++) {
        // Fine lengthwise scars.
        const x = random() * 256, y = random() * 256;
        g.strokeStyle = random() < 0.6 ? `rgba(95,40,38,${0.18 + random() * 0.22})` : `rgba(215,160,140,${0.15 + random() * 0.15})`;
        g.lineWidth = 0.5 + random() * 1.1;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (random() - 0.5) * 6, y + 10, x + (random() - 0.5) * 4, y + 8 + random() * 26); g.stroke();
      }
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(122,96,72,${0.1 + random() * 0.2})`;
        g.beginPath(); g.ellipse(random() * 256, random() * 256, 5 + random() * 16, 3 + random() * 10, random() * 3, 0, 7); g.fill();
      }
      for (let i = 0; i < 70; i++) {
        g.fillStyle = 'rgba(70,32,28,.6)';
        g.beginPath(); g.arc(random() * 256, random() * 256, 0.7 + random() * 0.9, 0, 7); g.fill();
      }
    });
    // Relief: small dimples and scar ridges.
    const bump = k.canvasTex(128, 128, (g) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
      const random = rng(31);
      for (let i = 0; i < 220; i++) {
        g.fillStyle = random() < 0.5 ? `rgba(40,40,40,${random() * 0.5})` : `rgba(220,220,220,${random() * 0.35})`;
        g.beginPath(); g.ellipse(random() * 128, random() * 128, 1 + random() * 2.5, 1 + random() * 5, 0, 0, 7); g.fill();
      }
    }, false);
    part(geo, new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.6, roughness: 0.86, envMap: k.env, envMapIntensity: 0.12 }));
    // A wiry rootlet at the narrow end.
    const tail = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-L / 2 + 0.003, R, 0), new THREE.Vector3(-L / 2 - 0.012, R - 0.002, 0.004), new THREE.Vector3(-L / 2 - 0.022, R - 0.007, 0.01)
    ), 5, 0.0018, 4);
    part(tail, k.mat('#6e3a30', { roughness: 0.9 }), 0, 0, 0, false);
  }

  // Garlic bulb: clove lobes under papery white skin with purple streaks,
  // a dry neck on top and a brown root plate underneath.
  function buildGarlic(s: Spec, part: Part) {
    const H = s.h * 0.88, R = s.w / 2;
    let geo = geoCache.get('garlic');
    if (!geo) {
      const pts: THREE.Vector2[] = [];
      const N = 22;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const belly = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.75);
        const neck = t > 0.8 ? R * 0.13 : 0;
        pts.push(new THREE.Vector2(i === 0 ? 0 : Math.max(R * belly, neck), t * H));
      }
      geo = new THREE.LatheGeometry(pts, k.lite ? 16 : 24);
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), t = p.getY(i) / H;
        const a = Math.atan2(z, x);
        // Eight cloves: creases between them fade out towards the neck and the base.
        const lobe = 1 - 0.07 * Math.pow(1 - Math.abs(Math.cos(a * 4)), 2) * Math.sin(Math.PI * Math.min(1, t * 1.15));
        p.setXYZ(i, x * lobe, p.getY(i), z * lobe);
      }
      geo.computeVertexNormals(); weld(geo);
      geoCache.set('garlic', geo);
    }
    const map = k.canvasTex(256, 128, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, '#e6dccb'); grad.addColorStop(0.2, '#f4f0e8'); grad.addColorStop(0.85, '#f1ebe1'); grad.addColorStop(1, '#cdb894');
      g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
      const random = rng(3301);
      for (let i = 0; i < 70; i++) {
        // Streaks run from the root up towards the neck; purple ones mostly low on the bulb.
        const x = random() * 256, purple = random() < 0.45;
        g.strokeStyle = purple ? `rgba(160,110,150,${0.2 + random() * 0.25})` : `rgba(190,175,150,${0.2 + random() * 0.2})`;
        g.lineWidth = 0.8 + random() * 1.6;
        g.beginPath(); g.moveTo(x, 118); g.bezierCurveTo(x + (random() - 0.5) * 8, 80, x + (random() - 0.5) * 8, 40, x + (random() - 0.5) * 4, purple ? 40 + random() * 40 : 12);
        g.stroke();
      }
    });
    part(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.62, envMap: k.env, envMapIntensity: 0.35 }));
    part(new THREE.CylinderGeometry(R * 0.1, R * 0.15, s.h * 0.14, 7), k.mat('#d8ccb0', { roughness: 0.9 }), 0, H + s.h * 0.05, 0);
    const root = part(new THREE.SphereGeometry(1, 8, 5), k.mat('#8d714d', { roughness: 1 }), 0, 0.002, 0, false);
    root.scale.set(R * 0.32, 0.003, R * 0.32);
  }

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
