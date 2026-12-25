import type { FlyerProduct } from '@/data/flyer';

/* Kassa sistemindəki adlar böyük hərflə və qısaltmalarla gəlir ("YAG KERE ANCHOR 380QR"):
   ekranda oxunaqlı ada çevrilir ("Yağ kərə Anchor 380 qr"). */
const WORDS: Record<string, string> = {
  YAG: 'Yağ', KERE: 'kərə', XAMA: 'Xama', YOGURT: 'Yoqurt', ICMELI: 'içməli', CIYELEK: 'çiyələk', SAFTALI: 'şaftalı', SHAFTALI: 'şaftalı',
  CIPSI: 'Çipsi', XLEBCI: 'xlebçi', DUYU: 'düyü', SOGAN: 'soğan', QARGIDALI: 'qarğıdalı', CILI: 'çili', NACO: 'naço', PENDIR: 'pendir',
  GOYERTI: 'göyərti', VAFLI: 'Vafli', CIYELEKLI: 'çiyələkli', 'KAKAO/FINDIQ': 'kakao/fındıq', LIMONLU: 'limonlu', SUDLU: 'südlü',
  BANAN: 'banan', SOKOLAD: 'şokolad', SU: 'Su', QAZLI: 'qazlı', LIMONAD: 'Limonad', QIZIL: 'Qızıl', QUYU: 'Quyu', DUSES: 'düşes',
  GUL: 'gül', REYHAN: 'reyhan', TERXUN: 'tərxun', UZUM: 'üzüm', ZIRINC: 'zirinc', KOMPOT: 'Kompot', BAGDAN: 'Bağdan', GOYEM: 'göyəm',
  HEYVA: 'heyva', ZOGAL: 'zoğal', FEYXOA: 'feyxoa', QADIN: 'Qadın', BEZI: 'bezi', 'GUND.': 'gündəlik', SALFET: 'Salfet', METBEX: 'mətbəx',
  RULON: 'rulon', YUYUCU: 'Yuyucu', TOZ: 'toz', AVT: 'avtomat', QARA: 'qara', GAVALI: 'gavalı', QARAGILE: 'qaragilə',
  'ALBALI-CIA': 'albalı-çia', ANANAS: 'ananas', MANGO: 'mango', MARAKUYA: 'marakuya', NATURAL: 'natural', KOLBASA: 'Kolbasa',
  SIGIR: 'sığır', TAVUK: 'tavuk', HINDI: 'hindi', PIZZA: 'pizza', FINAL: 'Final', MAYONEZ: 'Mayonez', SUMKA: 'çanta',
  MUSLUMANSKAYA: 'Musulmanskaya', VARYONOE: 'varyonoe', HALAL: 'halal', KQ: 'kq', ML: 'ml', L: 'L', PL: '', SH: '', 'SH.': '', KZ: '',
  NK: '', VK: '', ED: 'əd.', 'T/K': 't/k', LARGE: 'Large', FRESH: 'Fresh', PLUS: 'Plus', THIN: 'Thin', ZERO: 'Zero', SPRING: 'Spring',
  NORMAL: 'Normal', LEMON: 'Lemon', WHITE: 'White', COLOR: 'Color', PARFUMED: 'parfumlu', QAT: 'qat', ASSORTI: 'assorti',
  'B.SUFRE': 'Bizim Süfrə', SLADOK: 'Sladok', ISTISU: 'İstisu', CERK: 'Çerk'
};
const KEEP = new Set(['KDV', 'ACE', 'DR.KORNER', 'BUM']);
const UNITS: Record<string, string> = { QR: 'qr', KQ: 'kq', L: 'L', ML: 'ml', ED: 'əd.', QAT: 'qat' };

function word(w: string): string {
  if (WORDS[w] !== undefined) return WORDS[w];
  if (KEEP.has(w)) return w === 'DR.KORNER' ? 'Dr.Korner' : w;
  const unit = w.match(/^(\d+(?:[.,]\d+)?)(QR|KQ|L|ML|ED|QAT)$/);
  if (unit) return `${unit[1]} ${UNITS[unit[2]]}`;
  return /^\d/.test(w) ? w.toLowerCase() : w.charAt(0) + w.slice(1).toLowerCase();
}

/** "CIPSI LAYS 140QR XAMA GOYERTI" → "Çipsi Lays 140 qr xama göyərti" */
export function prettyName(raw: string): string {
  const s = raw.trim().split(/\s+/).map(word).filter(Boolean).join(' ')
    .replace(/\s0154$/, '')
    .replace(/\s\d{3}(\s\d{3})?$/, '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export type CategoryIcon = 'beef' | 'milk' | 'droplet' | 'wheat' | 'popcorn' | 'candy' | 'cup-soda' | 'heart' | 'sparkles' | 'shopping-basket';

export interface Category { id: string; label: string; icon: CategoryIcon; tint: string }

export const CATEGORIES: readonly Category[] = [
  { id: 'et', label: 'Ət məhsulları', icon: 'beef', tint: '#f97066' },
  { id: 'sud', label: 'Süd məhsulları', icon: 'milk', tint: '#53b1fd' },
  { id: 'yag', label: 'Yağlar', icon: 'droplet', tint: '#fdb022' },
  { id: 'erzaq', label: 'Ərzaq', icon: 'wheat', tint: '#d6a66b' },
  { id: 'qelyanalti', label: 'Qəlyanaltı', icon: 'popcorn', tint: '#f79009' },
  { id: 'sirniyyat', label: 'Şirniyyat', icon: 'candy', tint: '#ee46bc' },
  { id: 'icki', label: 'İçkilər', icon: 'cup-soda', tint: '#2ed3b7' },
  { id: 'gigiyena', label: 'Gigiyena', icon: 'heart', tint: '#f670c7' },
  { id: 'meiset', label: 'Məişət', icon: 'sparkles', tint: '#7a5af8' },
  { id: 'diger', label: 'Digər', icon: 'shopping-basket', tint: '#98a2b3' }
];

const RULES: readonly [RegExp, string][] = [
  [/^(KOLBASA|SOSISKA|SUCUQ|ET )/, 'et'],
  [/^YAG/, 'yag'],
  [/^(XAMA|YOGURT|SUD|KEFIR|PENDIR|AYRAN)/, 'sud'],
  [/^(CIPSI|CIPS|SEMKI|KRAKER)/, 'qelyanalti'],
  [/^(DUYU|MAYONEZ|UN |MAKARON|SEKER|KETCUP)/, 'erzaq'],
  [/^(VAFLI|KDV|SOKOLAD|KONFET|PECENYE|TORT)/, 'sirniyyat'],
  [/^(SU |COCA|PEPSI|LIMONAD|KOMPOT|SIRE|CAY|QEHVE)/, 'icki'],
  [/^(QADIN BEZI|USAQ BEZI|SAMPUN|DIS)/, 'gigiyena'],
  [/^(ACE|YUYUCU|SALFET|TUALET|FAIRY)/, 'meiset']
];

/** Məhsulun kateqoriyası adının əvvəlinə görə tapılır */
export function categoryOf(raw: string): Category {
  const s = raw.toUpperCase();
  const id = RULES.find(([re]) => re.test(s))?.[1] ?? 'diger';
  return CATEGORIES.find((c) => c.id === id)!;
}

const GENERIC = new Set(['KOLBASA', 'YAG', 'KERE', 'XAMA', 'YOGURT', 'CIPSI', 'XLEBCI', 'DUYU', 'MAYONEZ', 'VAFLI', 'SU', 'LIMONAD', 'KOMPOT', 'QADIN', 'BEZI', 'SALFET', 'YUYUCU', 'TOZ', 'CERK', 'FINAL']);

/** Şəkli olmayan məhsulun yer tutucusunda göstərilən marka ("LAYS") */
export function brandWord(raw: string): string {
  const w = raw.toUpperCase().split(/\s+/).find((x) => !GENERIC.has(x) && /^[A-Z.]{3,}$/.test(x));
  if (!w) return '';
  if (w === 'B.SUFRE') return 'Bizim Süfrə';
  if (w === 'DR.KORNER') return 'Dr.Korner';
  return w.length <= 4 ? w : w.charAt(0) + w.slice(1).toLowerCase();
}

/** Endirim faizi (tam ədəd) */
export const discount = (p: FlyerProduct) => (p.oldPrice > 0 ? Math.round(((p.oldPrice - p.newPrice) / p.oldPrice) * 100) : 0);

/** 2.5 → "2.50 ₼" */
export const money = (n: number) => `${n.toFixed(2)} ₼`;

export const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'];

/** "25–27 Dekabr" və ya "30 Noyabr – 2 Dekabr" */
export function dateRange(start: string, end: string): string {
  const a = new Date(`${start}T00:00:00`);
  const b = new Date(`${end}T00:00:00`);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()}–${b.getDate()} ${MONTHS[a.getMonth()]}`
    : `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]}`;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** "25 Dek" */
export const shortDay = (t: number) => { const d = new Date(t); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`; };
/** "25 Dek, 14:05" */
export const dateTime = (t: number) => { const d = new Date(t); return `${shortDay(t)}, ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
/** 23011 → "23 011" */
export const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
/** n-in ümumidə payı, bir onluqla */
export const share = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 1000) / 10 : 0);

/** Təsadüfi görünən, amma toxumdan asılı ardıcıllıq (eyni toxum – eyni nəticə) */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 1831565813) >>> 0;
    let c = s;
    c = Math.imul(c ^ (c >>> 15), c | 1);
    c ^= c + Math.imul(c ^ (c >>> 7), c | 61);
    return ((c ^ (c >>> 14)) >>> 0) / 4294967296;
  };
}

/** Qısa unikal id */
export const uid = (prefix = '') => prefix + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
