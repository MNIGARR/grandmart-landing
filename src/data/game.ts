import { PRODUCT_BY_ID, PRODUCTS } from './products';
import type { Product } from '@/types';

/** "1 kq" → 1, "1,5 kq" → 1.5; kiloqramla yazılmayıbsa (məs. "1 ədəd") 0 */
export const sizeKg = (size: string) => {
  const m = /^([\d.,]+)\s*kq$/i.exec(size.trim());
  return m ? parseFloat(m[1].replace(',', '.')) || 0 : 0;
};

/**
 * Çəki ilə satılan meyvə-tərəvəz: ölçüsü kiloqramla yazılan hər meyvə-tərəvəz (rəfdə tökülü durur).
 * Rəfdən tək-tək kisəyə yığılır, bölmədəki tərəzidə çəkilir, kisəyə barkodlu etiket yapışdırılır,
 * kassada həmin etiketlə ödənilir. Ədədlə satılanlar ("1 ədəd") adi məhsul kimi arabaya düşür.
 */
export const byWeight = (id: string) => {
  const p = PRODUCT_BY_ID[id];
  return !!p && p.cat === 'produce' && sizeKg(p.size) > 0;
};

/** 1 kq-ın qiyməti: kataloqdakı qiymət ölçüyə bölünür (məs. 1,5 kq – 2,30 ₼ → 1,53 ₼/kq) */
export const kgPrice = (id: string) => {
  const p = PRODUCT_BY_ID[id];
  const kg = sizeKg(p.size);
  return kg > 0 ? Math.round((p.price / kg) * 100) / 100 : p.price;
};

/** bir ədədin orta çəkisi (kq); siyahıda olmayanlar 0,2 kq sayılır */
const PIECE_KG: Readonly<Record<string, number>> = {
  apple: 0.2, 'apple-pink-lady': 0.19, 'apple-granny-smith': 0.2, pear: 0.21,
  orange: 0.23, 'orange-turkey': 0.24, grapefruit: 0.38, mandarin: 0.09,
  banana: 0.95, persimmon: 0.22, tomato: 0.13, cucumber: 0.14,
  potato: 0.17, 'potato-red': 0.16, garlic: 0.05, 'pepper-carliston': 0.08,
  'red-cabbage': 1.3, broccoli: 0.45, zucchini: 0.28, 'pumpkin-mini': 0.85,
  carrot: 0.12, 'potato-fry': 0.18, 'potato-grill': 0.2
};

/** Rəfdəki konkret ədədin çəkisi: ədədlər bir-birindən bir az fərqlənir, eyni ədəd isə həmişə eyni çəkir */
export function pieceKg(id: string, key: number) {
  const r = Math.sin((key + 1) * 12.9898 + id.length * 78.233) * 43758.5453;
  return (PIECE_KG[id] ?? 0.2) * (0.86 + (r - Math.floor(r)) * 0.28);
}

/** Tərəzi masası: meyvə-tərəvəzin B bloku ilə cənub divarı arasındakı keçiddə (işçi şimalda, alıcı cənubda) */
export const SCALE_DESK = { x: -5.6, z: 14.7, width: 1.3, depth: 0.62 } as const;

type ShelfKind = 'produce' | 'shelf' | 'fridge' | 'freezer' | 'promo';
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
    : PRODUCTS.filter(p => department(p) === key);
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
    ...island(-13.9, 8, 5.6), ...island(-13.9, 12.1, 5.6),
    [-15.15, 17.1, '-z', 8.1, 0.8], [-6.55, 17.1, '-z', 9.1, 0.8],
    [-6.55, 12.9, '-z', 9.1, 0.8]
  ]),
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
  ...section('pets', 'HEYVAN YEMİ', '#387755', 'shelf', [[19.7, 9.25, '-x', 4.9, 0.6]])
];

export const CHECKOUT = { x: 2.75, z: 14.7, length: 3.8 } as const;
