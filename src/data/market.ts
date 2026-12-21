import type { Product } from '@/types';
import { PRODUCT_BY_ID as STORE } from './products';

// Only the game sells these individual pastries. They must never enter the website's cart.
export const BAKES = [
  { id: 'tendir', name: 'Təndir çörəyi', price: 1.8 },
  { id: 'qogal', name: 'Şorqoğal', price: 0.95 },
  { id: 'paxlava', name: 'Bakı paxlavası', price: 1.8 },
  { id: 'sekerbura', name: 'Şəkərbura', price: 1.5 },
].map((b): Product => ({
  ...b,
  cat: 'bakery',
  sub: 'Təndir və şirniyyat',
  size: '1 ədəd',
  img: '/market/' + b.id + '.svg',
}));

export const PRODUCT_BY_ID: Record<string, Product> = {
  ...STORE,
  ...Object.fromEntries(BAKES.map((b) => [b.id, b])),
};
export const isBake = (id: string) => BAKES.some((b) => b.id === id);
export const CASHIERS = { 1: 'Aysel', 2: 'Leyla' } as const;
