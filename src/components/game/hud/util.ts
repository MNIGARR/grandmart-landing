import { SHELF_FACES } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';

export interface Picked { id: string; key: number }

export const name = (id: string) => PRODUCT_BY_ID[id].name;
/** məhsulun durduğu rəfin lövhə adı */
export const aisle = (id: string) => SHELF_FACES.find((f) => f.ids.includes(id))?.sign ?? 'MEGASTORE';
export const countOf = (basket: Picked[], id: string) => basket.filter((b) => b.id === id).length;
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const starsFor = (sec: number) => (sec <= 75 ? 3 : sec <= 150 ? 2 : 1);
