import { BAKES } from './market';
import { PRODUCTS } from './products';
import type { Product } from '@/types';

interface GameLevel {
  title: string;
  story: string;
  /** məhsul id → lazım olan say */
  need: Readonly<Record<string, number>>;
}

export const GAME_LEVELS: readonly GameLevel[] = [
  { title: 'Səhər yeməyi', story: 'Ailə oyanır – səhər süfrəsi üçün lazım olanları tapın.', need: { 'qaymaq-qatiq': 1, 'akadia-feta': 1, 'zira-fig': 1, 'final-tea': 1 } },
  { title: 'Axşam yeməyi', story: 'Axşama toyuqlu makaron bişəcək. Spagetti, toyuq, pomidor və 2 su götürün.', need: { 'ankara-spaghetti': 1, 'shirvan-quarters': 1, tomato: 1, borjomi: 2 } },
  { title: 'Təmizlik günü', story: 'Evi bayrama hazırlayırıq.', need: { fairy: 1, chaika: 1, 'sun-dispenser': 2, 'aura-towel': 1, 'pure-sense-soap': 1 } },
  { title: 'Bayram süfrəsi', story: 'Qonaqlar gəlir! Siyahını diqqətlə oxuyun.', need: { apple: 2, orange: 2, banana: 1, merci: 2, 'natura-pomegranate': 1, 'nescafe-classic-jar': 1, 'shirvan-file': 1 } }
];

type ShelfKind = 'produce' | 'shelf' | 'fridge' | 'freezer' | 'promo' | 'oven';
type Facing = '+x' | '-x' | '+z' | '-z';

export interface ShelfFace {
  section: string;
  kind: ShelfKind;
  x: number;
  z: number;
  facing: Facing;
  length: number;
  depth: number;
  sign: string;
  color: string;
  ids: readonly string[];
}

function department({ cat, sub }: Product) {
  switch (cat) {
    case 'grocery':
      if (/çay|qəhvə|Cem/.test(sub)) return 'tea';
      if (/makaron|Spagetti/.test(sub)) return 'pasta';
      return 'dry';
    case 'dried': case 'flour': return 'dry';
    case 'health': return /çörək/.test(sub) ? 'bread' : 'tea';
    case 'bakery': case 'catering': return 'bread';
    case 'eggs': case 'dairy': return 'dairy';
    case 'fish': case 'meat': return 'meat';
    case 'sweets': return 'tea';
    case 'alcohol': case 'drinks': return 'drinks';
    case 'baby': case 'care': return 'care';
    case 'frozen': case 'produce': case 'pets': return cat;
    default: return 'home';
  }
}

type Placement = [x: number, z: number, facing: Facing, length: number, depth: number];

/** Eyni adanın iki üzünün arxası mərkəz xəttində birləşir. */
function island(x: number, z: number, length: number, width = 1.4): Placement[] {
  return [[x, z - width / 4, '-z', length, width / 2], [x, z + width / 4, '+z', length, width / 2]];
}

function section(key: ReturnType<typeof department> | 'promo', sign: string, color: string, kind: ShelfKind, placements: Placement[]): ShelfFace[] {
  const products = key === 'promo'
    ? PRODUCTS.filter(p => p.old && ['grocery', 'drinks', 'sweets', 'home', 'dried', 'health'].includes(p.cat)).slice(0, 12)
    : PRODUCTS.filter(p => department(p) === key && (key !== 'produce' || !['cucumber','tomato'].includes(p.id)));
  // Eyni kateqoriyadakı malları yanaşı saxlayırıq.
  const length = placements.reduce((sum, place) => sum + place[3], 0);
  let offset = 0;
  return placements.map(([x, z, facing, span, depth]) => {
    const start = Math.round(offset / length * products.length);
    offset += span;
    const end = Math.round(offset / length * products.length);
    const ids = products.slice(start, Math.max(start + 1, end)).map(p => p.id);
    return { section: key, kind, x, z, facing, length: span, depth, sign, color, ids };
  });
}

// The full service bay fills the recess between the butcher and the stockroom.
export const BAKERY: ShelfFace = {
  section: 'oven', kind: 'oven', x: 9, z: -15.75, length: 5.84, depth: 3.5, facing: '+z',
  sign: 'TƏNDİR VƏ ŞİRNİYYAT', color: '#683421', ids: BAKES.map(b => b.id)
};

export const SHELF_FACES: readonly ShelfFace[] = [
  ...section('dairy', 'SÜD MƏHSULLARI', '#196ba2', 'fridge', [
    [-19.55, -12.1, '+x', 9, 0.9], [-14.55, -17.05, '+z', 9.1, 0.9],
    ...island(-14.9, -13.4, 3.4), ...island(-14.9, -9.5, 3.4)
  ]),
  ...section('meat', 'ƏT, QUŞ VƏ BALIQ', '#a8202a', 'fridge', [
    [-5.5, -14.25, '+z', 8.8, 0.9], [2.5, -14.25, '+z', 7, 0.9]
  ]),
  ...section('frozen', 'DONDURULMUŞ', '#18728e', 'freezer', [
    ...island(-4.875, -10, 3.85, 2.6), ...island(1.475, -10, 3.85, 2.6)
  ]),
  ...section('bread', 'ÇÖRƏK VƏ QƏNNADI', '#99562a', 'shelf', [
    [-19.7, -2.75, '+x', 9.5, 0.6], ...island(-14, -3, 5.8)
  ]),
  ...section('produce', 'MEYVƏ-TƏRƏVƏZ', '#29703e', 'produce', [
    [-19.6, 9.35, '+x', 14.7, 0.8], ...island(-13.9, 3.9, 5.6),
     ...island(-13.9, 12.1, 5.6),
    [-15.15, 17.1, '-z', 8.1, 0.8], [-7.7, 17.1, '-z', 6.8, 0.8]
  ]),
  ...(['-z', '+z'] as const).map(facing => ({
    section: 'produce', sign: 'MEYVƏ-TƏRƏVƏZ', color: '#224737', kind: 'produce' as const,
    x: -13.9, z: facing === '-z' ? 7.65 : 8.35, facing, length: 5.6, depth: .7,
    ids: facing === '-z' ? ['cucumber','tomato','pepper-carliston','apple'] : ['apple','pepper-carliston','tomato','cucumber']
  })),
  ...section('dry', 'BAKALEYA VƏ ƏDVİYYAT', '#af5c1e', 'shelf', island(-2.6, -5.5, 12)),
  ...section('pasta', 'KONSERV VƏ MAKARON', '#c12626', 'shelf', island(-2.6, -1.6, 12)),
  ...section('tea', 'ÇAY, QƏHVƏ VƏ ŞİRNİYYAT', '#882943', 'shelf', island(-2.6, 2.3, 12)),
  ...section('drinks', 'İÇKİLƏR', '#126396', 'shelf', island(-2.6, 6.2, 12)),
  ...section('promo', 'AKSİYA', '#d71920', 'promo', [
    ...island(8.5, -2, 3.6), ...island(8.5, 2.5, 3.6), ...island(8.5, 7, 3.6)
  ]),
  ...section('home', 'TƏMİZLİK VƏ MƏİŞƏT', '#59508b', 'shelf', [
    [19.7, -6.15, '-x', 11.3, 0.6], [16.55, -6.15, '+x', 6.3, 0.7], [15.85, -6.15, '-x', 6.3, 0.7]
  ]),
  ...section('care', 'ŞƏXSİ GİGİYENA', '#a3386d', 'shelf', [
    [19.7, 3.15, '-x', 7.3, 0.6], [16.55, 5.6, '+x', 7.2, 0.7], [15.85, 5.6, '-x', 7.2, 0.7]
  ]),
  ...section('pets', 'HEYVAN YEMİ', '#387755', 'shelf', [[19.7, 9.25, '-x', 4.9, 0.6]]),
  BAKERY
];

export const CHECKOUT = { x: 2.75, z: 13.1, length: 3.8 } as const;
