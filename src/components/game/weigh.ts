/**
 * Meyvə-tərəvəzin çəkisi, qiyməti və etiketin barkodu. Həm HUD, həm 3D səhnə (etiket teksturası) istifadə edir,
 * ona görə three.js-dən asılı deyil.
 *
 * Barkod real marketlərdəki kimi daxili EAN-13-dür: "2" (daxili kod) + "2" (çəkili mal) + 5 rəqəmli məhsul kodu (PLU)
 * + 5 rəqəmli çəki (qramla) + yoxlama rəqəmi.
 */
import { byWeight, kgPrice, pieceKg } from '@/data/game';
import { PRODUCTS } from '@/data/products';

export interface Picked { id: string; key: number }

/** Kisə: eyni məhsulun ədədləri bir kisəyə yığılır */
export interface Bag { id: string; keys: number[] }

/** Tərəzinin çap etdiyi etiket */
export interface Label {
  /** hansı ədədlər çəkilib: kisəyə ədəd əlavə olunsa və ya çıxarılsa, etiket keçərsiz olur */
  sig: string;
  kg: number;
  total: number;
  code: string;
}

export const sig = (keys: readonly number[]) => [...keys].sort((a, b) => a - b).join('.');

/** səbətdəki çəkili ədədləri kisələrə bölür (səbətə ilk düşmə sırası ilə) */
export function bagsOf(basket: readonly Picked[]): Bag[] {
  const map = new Map<string, Bag>();
  for (const b of basket) {
    if (!byWeight(b.id)) continue;
    const bag = map.get(b.id) ?? { id: b.id, keys: [] };
    bag.keys.push(b.key);
    map.set(b.id, bag);
  }
  return [...map.values()];
}

export const labelled = (bag: Bag, labels: Readonly<Record<string, Label>>) => labels[bag.id]?.sig === sig(bag.keys);

const PLU = new Map(PRODUCTS.map((p, i) => [p.id, 1000 + i]));

/** EAN-13 yoxlama rəqəmi: soldan tək yerlər ×1, cüt yerlər ×3 */
export function ean13(digits12: string) {
  const sum = [...digits12].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return digits12 + ((10 - (sum % 10)) % 10);
}

/** Kisəni çəkir: ədədlərin çəkisi toplanır, tərəzi kimi qramla yuvarlaqlaşdırılır */
export function weigh(bag: Bag): Label {
  const grams = Math.round(bag.keys.reduce((s, k) => s + pieceKg(bag.id, k), 0) * 1000);
  const kg = grams / 1000;
  const total = Math.round(kg * kgPrice(bag.id) * 100) / 100;
  const plu = String(PLU.get(bag.id) ?? 99999).padStart(5, '0').slice(-5);
  return { sig: sig(bag.keys), kg, total, code: ean13(`22${plu}${String(grams).padStart(5, '0').slice(-5)}`) };
}

/** 0.845 → "0,845 kq" */
export const kgText = (kg: number) => `${kg.toFixed(3).replace('.', ',')} kq`;

/* ---------- EAN-13 ştrixləri ---------- */
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/** 13 rəqəmli kod → 95 modul ("1" – qara zolaq) */
export function eanBits(code: string) {
  const d = [...code].map(Number);
  const parity = PARITY[d[0]];
  let bits = '101';
  for (let i = 1; i <= 6; i++) bits += (parity[i - 1] === 'L' ? L : G)[d[i]];
  bits += '01010';
  for (let i = 7; i <= 12; i++) bits += R[d[i]];
  return `${bits}101`;
}
