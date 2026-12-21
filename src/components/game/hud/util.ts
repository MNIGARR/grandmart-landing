import { SHELF_FACES, byWeight, kgPrice } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/products';
import { money } from '@/lib/format';

export type { Picked } from '../weigh';

export const name = (id: string) => PRODUCT_BY_ID[id].name;
/** rəfdəki qiymət: çəkili meyvə-tərəvəzdə kiloqram üçün */
export const unitPrice = (id: string) => (byWeight(id) ? `${money(kgPrice(id))} / kq` : money(PRODUCT_BY_ID[id].price));
/** məhsulun durduğu rəfin lövhə adı */
export const aisle = (id: string) => SHELF_FACES.find((f) => f.ids.includes(id))?.sign ?? 'MEGASTORE';
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
