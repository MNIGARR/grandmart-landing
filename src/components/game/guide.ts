import { SHELF_FACES } from '@/data/game';
import { PRODUCT_BY_ID } from '@/data/market';
import { azn, price, loose } from './shopping';

export function normalizeQuery(q: string) {
  return q
    .toLocaleLowerCase('az')
    .replaceAll('ə', 'e')
    .replaceAll('ı', 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}
// Index only products whose shelf locations are reachable by the scene controller.
const locations = new Map<string, string>();
for (const shelf of SHELF_FACES) {
  for (const id of shelf.ids) if (!locations.has(id)) locations.set(id, shelf.sign);
}
export const catalogue = Array.from(locations, ([id, section]) => {
  const p = PRODUCT_BY_ID[id];
  return {
    id,
    section,
    product: p,
    name: normalizeQuery(p.name),
    search: normalizeQuery(p.name + ' ' + section),
    group: normalizeQuery(p.sub),
    discount: !!p.old && p.old > p.price,
    amount: azn(price(id)) + (loose(id) ? '/kq' : ''),
  };
});
export function lookup(query: string, offers = false) {
  const key = normalizeQuery(query);
  const words = key.split(/\s+/);
  const pool = offers ? catalogue.filter((p) => p.discount) : catalogue;
  const results = pool.filter((p) => words.every((w) => p.search.includes(w)));
  // Only fall back to the site's broader subcategories if no product or shelf matches.
  if (!results.length && !catalogue.some((p) => p.name === key))
    return pool.filter((p) => words.every((w) => p.group.includes(w)));
  if (key)
    results.sort(
      (a, b) =>
        Number(b.name === key) - Number(a.name === key) ||
        Number(b.name.startsWith(key)) - Number(a.name.startsWith(key)),
    );
  return results;
}
