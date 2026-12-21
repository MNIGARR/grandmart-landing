import { GAME_LEVELS } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/market';

export const TRIAL = -1,
  FREE = -2;
export const weighted = [
  'apple',
  'apple-pink-lady',
  'apple-granny-smith',
  'cucumber',
  'pear',
  'orange',
  'orange-turkey',
  'grapefruit',
  'mandarin',
  'banana',
  'persimmon',
  'tomato',
  'potato',
  'potato-red',
  'garlic',
  'pepper-carliston',
  'red-cabbage',
  'broccoli',
  'zucchini',
  'pumpkin-mini',
];
const weights = [172, 186, 162, 208, 177, 196, 180, 310, 98, 125, 156, 156, 203, 194, 62, 81, 1250, 362, 290, 1350];
export const loose = (id: string) => weighted.includes(id);
export const large = (id: string) => id === 'red-cabbage' || id === 'pumpkin-mini';
export const plu = (id: string) => String(101 + weighted.indexOf(id));
export const price = (id: string) => Math.round(PRODUCT_BY_ID[id].price * 100);
export const cost = (id: string, g: number) => (loose(id) ? Math.floor((g * price(id) + 500) / 1000) : price(id));
export const azn = (cents: number) => (cents / 100).toFixed(2).replace('.', ',') + ' ₼';
export const kg = (g: number) => (g / 1000).toFixed(3).replace('.', ',') + ' kq';
export type Carrier = 'cart' | 'basket' | 'hands';
export type Piece = { key: number; id: string; g: number };
export type Ticket = { serial: number; station: 1 | 2; contents: string; grams: number; cents: number };
export type Line = { id: string; uid: number; items: Piece[]; ticket?: Ticket };
export type Sale = {
  lines: Line[];
  nextSerial: number;
  roll: 'flat' | 'open' | null;
  filling: number | null;
  scanned: number[];
  lane: 1 | 2 | null;
  payment: null | { method: 'cash' | 'card'; tender: number; total: number };
  packed: boolean;
};
export function emptySale(): Sale {
  return { lines: [], nextSerial: 1, roll: null, filling: null, scanned: [], lane: null, payment: null, packed: false };
}
export function portion(id: string, key: number, ordinal: number): Piece {
  const ix = weighted.indexOf(id);
  const g =
    ix < 0
      ? 0
      : id === 'cucumber'
        ? [208, 219, 193][ordinal % 3]
        : Math.round(weights[ix] * (1 + (((key * 31) % 17) - 8) * 0.012));
  return { id, key, g };
}
export const grams = (line: Line) => line.items.reduce((g, p) => g + p.g, 0);
export const contents = (line: Line) => line.id + ':' + line.items.map((p) => p.key + '-' + p.g).join('/');
export function valid(l: Line) {
  if (!loose(l.id)) return true;
  const t = l.ticket;
  return !!t && t.contents === contents(l) && t.grams === grams(l) && t.cents === cost(l.id, t.grams);
}
export const value = (l: Line) => (valid(l) ? cost(l.id, grams(l)) : 0);
export const total = (s: Sale) => s.lines.reduce((v, l) => v + value(l), 0);
export function canAdd(s: Sale, p: Piece, carrier: Carrier): string {
  if (s.payment || s.lines.some((l) => l.items.some((item) => item.key === p.key))) return 'Bu məhsul artıq götürülüb.';
  const needsBag = loose(p.id) && !large(p.id);
  const active = s.lines.find((l) => l.uid === s.filling);
  if (needsBag && active && active.id !== p.id) return 'Başqa çeşid üçün əvvəl torbanı bağlayın.';
  if (needsBag && !active && s.roll !== 'open')
    return s.roll === 'flat' ? 'Torbanın ağzını açın.' : 'Əvvəl rulondan torba götürün.';
  if (needsBag && active && (grams(active) + p.g > 2000 || active.items.length >= 12))
    return 'Torba doludur. Bağlayıb yenisini götürün.';
  if ((!needsBag || !active) && s.lines.length >= { hands: 1, basket: 10, cart: 32 }[carrier])
    return 'Yer yoxdur. Daha böyük səbət və ya araba seçin.';
  return '';
}
export function addPiece(s: Sale, p: Piece, carrier: Carrier): Sale {
  if (canAdd(s, p, carrier)) return s;
  const bag = loose(p.id) && !large(p.id);
  if (bag && s.filling !== null)
    return {
      ...s,
      lines: s.lines.map((l) => (l.uid === s.filling ? { ...l, ticket: undefined, items: [...l.items, p] } : l)),
    };
  return {
    ...s,
    lines: [...s.lines, { id: p.id, uid: s.nextSerial, items: [p] }],
    filling: bag ? s.nextSerial : null,
    roll: bag ? null : s.roll,
    nextSerial: s.nextSerial + 1,
  };
}
export function removePiece(s: Sale, key: number): Sale {
  const l = s.lines.find((a) => a.items.some((p) => p.key === key));
  if (!l || s.payment || s.scanned.includes(l.uid)) return s;
  const items = l.items.filter((a) => a.key !== key);
  const empty = !items.length;
  return {
    ...s,
    lines: empty
      ? s.lines.filter((a) => a !== l)
      : s.lines.map((a) => (a === l ? { ...l, items, ticket: undefined } : a)),
    filling: empty && l.uid === s.filling ? null : s.filling,
    roll: empty && l.uid === s.filling ? 'open' : s.roll,
  };
}
export function printTicket(s: Sale, l: Line, code: string, station: 1 | 2): Ticket | null {
  if (
    s.payment ||
    s.scanned.includes(l.uid) ||
    !s.lines.includes(l) ||
    !loose(l.id) ||
    !grams(l) ||
    grams(l) > 2000 ||
    code !== plu(l.id)
  )
    return null;
  return { serial: s.nextSerial, station, contents: contents(l), grams: grams(l), cents: cost(l.id, grams(l)) };
}
export function attach(s: Sale, uid: number, t: Ticket): Sale {
  const l = s.lines.find((a) => a.uid === uid);
  if (!l || s.payment || s.scanned.includes(uid) || t.serial !== s.nextSerial || !valid({ ...l, ticket: t })) return s;
  return {
    ...s,
    nextSerial: s.nextSerial + 1,
    lines: s.lines.map((a) => (a === l ? { ...l, ticket: t } : a)),
    filling: s.filling === uid ? null : s.filling,
  };
}
export function scan(s: Sale, uid: number, lane: 1 | 2): Sale {
  if (
    s.payment ||
    s.scanned.includes(uid) ||
    (s.lane && lane !== s.lane) ||
    !s.lines.some((l) => l.uid === uid && valid(l))
  )
    return s;
  return { ...s, scanned: [...s.scanned, uid], lane };
}
export function goals(level: number) {
  const needs: Readonly<Record<string, number>> =
    level === TRIAL ? { cucumber: 1 } : level === FREE ? {} : GAME_LEVELS[level].need;
  return Object.entries(needs).map(([id, n]) => ({
    id,
    n,
    range: id === 'cucumber' ? [550, 700] : id === 'tomato' ? [900, 1100] : null,
  }));
}
export const titleFor = (level: number) =>
  level === TRIAL ? 'İlk alış-verişim' : level === FREE ? 'Sərbəst gəzinti' : GAME_LEVELS[level].title;
export function progress(s: Sale, level: number) {
  const list = goals(level).map((goal) => {
    const lines = s.lines.filter((l) => l.id === goal.id);
    const count = lines.reduce((n, l) => n + l.items.length, 0),
      g = lines.reduce((n, l) => n + grams(l), 0);
    const weighed = lines.every(valid);
    const match = goal.range ? g >= goal.range[0] && g <= goal.range[1] : count === goal.n;
    return { ...goal, count, g, weighed, done: match && weighed };
  });
  const extra = level === FREE ? [] : s.lines.filter((l) => !list.some((a) => a.id === l.id));
  return { list, extra, ready: !!s.lines.length && !extra.length && list.every((a) => a.done) && s.lines.every(valid) };
}
export function pay(s: Sale, level: number, method: 'card' | 'cash', tender: number): Sale {
  const sum = total(s);
  if (
    s.payment ||
    !s.lane ||
    !progress(s, level).ready ||
    !s.lines.every((l) => s.scanned.includes(l.uid)) ||
    !Number.isSafeInteger(tender) ||
    tender < sum
  )
    return s;
  return { ...s, payment: { method, tender: method === 'cash' ? tender : sum, total: sum } };
}
