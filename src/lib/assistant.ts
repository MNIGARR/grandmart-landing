/* Maskot-köməkçinin "beyni": mesajdan büdcə və istəyi çıxarır, kataloqdan 4-ə qədər məhsul seçir. Server tələb etmir. */
import { ASSISTANT_TEXT as T, EVERYDAY, RULES, SUPPORT, VOICES, type Rule } from '@/data/assistant';
import { PRODUCT_BY_ID, PRODUCTS, productsOf } from '@/data/products';
import { money, normalize } from '@/lib/format';
import type { MascotId } from '@/lib/mascot';
import type { Product } from '@/types';

export interface Query {
  budget: number | null;
  rules: Rule[];
  sale: boolean;
  cheap: boolean;
}

export interface Reply {
  text: string;
  note?: string;
  ids: string[];
  link?: boolean;
  /** "başqa variant" və davam sualları üçün yadda saxlanılır */
  query?: Query;
}

const MAX_ITEMS = 4;

/** büdcə cümləsinin sözləri: "büdcəm 15 manatdır", "20 azn var" */
const BUDGET_WORDS = /^(\d+|manat\w*|azn|man|m|qepik\w*|budce\w*|pulum|var|qeder|ye|e|a|menim|cemi|ucun)$/;

const wordsOf = (s: string) => s.split(/[^a-z0-9-]+/).filter(Boolean);

function has(keys: string[], text: string, words: string[]): boolean {
  return keys.some((key) => {
    if (key.includes(' ')) return ` ${text}`.includes(` ${key}`);
    if (key.startsWith('=')) return words.includes(key.slice(1));
    return words.some((w) => (key.length <= 3 ? w === key : w.startsWith(key)));
  });
}

const num = (s: string) => parseFloat(s.replace(',', '.'));

function budgetOf(text: string): number | null {
  const manat = text.match(/(\d+(?:[.,]\d+)?)\s*(?:₼|azn|manat|man\b|m\b)/) ?? text.match(/₼\s*(\d+(?:[.,]\d+)?)/);
  const qepik = text.match(/(\d+)\s*qepik/);
  if (manat || qepik) return (manat ? num(manat[1]) : 0) + (qepik ? num(qepik[1]) / 100 : 0);
  // valyutasız rəqəm büdcə sayılır, ölçü və say bildirmirsə ("2 nəfərlik", "1 kq")
  const bare = text.match(/(?<![\d.,])(\d+(?:[.,]\d+)?)(?![\d.,])(?!\s*-?\s*(?:kq|kg|qr|gr|q\b|l\b|litr|ml|eded|dene|nefer|yas|gun|ay\b|%|faiz))/);
  return bare ? num(bare[1]) : null;
}

function parse(message: string): { query: Query; text: string; words: string[] } {
  // "təklif et", "kömək edin" – buradakı "et" ət deyil
  const text = normalize(message).replace(/\b(teklif|tovsiye|meslehet|komek|sifaris|elave|devam) e[td]\w*/g, '$1');
  const words = wordsOf(text);
  return {
    text,
    words,
    query: {
      budget: budgetOf(text),
      rules: RULES.filter((r) => has(r.keys, text, words)),
      sale: has(['endirim', 'aksiya', 'kampaniya'], text, words),
      cheap: has(['ucuz', 'serfeli', 'qenaet'], text, words)
    }
  };
}

/** Büdcəyə sığan ən yaxşı 1–4 məhsulluq dəst: bütün variantlar yoxlanılır, kiçik təsadüf seçimi rəngarəng edir */
function bestSet(pool: Product[], score: (set: Product[], sum: number) => number, budget: number | null): Product[] {
  let best: Product[] = [];
  let bestScore = -Infinity;
  const set: Product[] = [];
  const walk = (from: number, sum: number) => {
    if (set.length) {
      const s = score(set, sum);
      if (s > bestScore) { bestScore = s; best = [...set]; }
    }
    if (set.length === MAX_ITEMS) return;
    for (let i = from; i < pool.length; i++) {
      const next = sum + pool[i].price;
      if (budget !== null && next > budget + 0.001) continue;
      set.push(pool[i]);
      walk(i + 1, next);
      set.pop();
    }
  };
  walk(0, 0);
  return best;
}

function candidates(q: Query, exclude: readonly string[]): { pool: Product[]; core: Set<string> } {
  const core = new Set(q.rules.flatMap((r) => r.ids));
  let ids = [...new Set([...core, ...q.rules.flatMap((r) => r.extra ?? [])])];
  if (!ids.length) ids = q.sale ? PRODUCTS.filter((p) => p.old).map((p) => p.id) : [...EVERYDAY];
  const fresh = ids.filter((id) => !exclude.includes(id));
  // yeni variant üçün kifayət qədər məhsul qalmayıbsa, əvvəlkilər də qayıdır
  if (fresh.length >= 3) ids = fresh;
  return { pool: productsOf(ids.slice(0, 24)), core };
}

function recommend(q: Query, who: MascotId, exclude: readonly string[]): Reply {
  const voice = VOICES[who];
  const { pool, core } = candidates(q, exclude);
  const jitter = new Map(pool.map((p) => [p.id, Math.random()]));

  const set = bestSet(pool, (items, sum) => {
    const covered = q.rules.filter((r) => items.some((p) => r.ids.includes(p.id))).length;
    let score = covered * 20 + items.length * 8;
    for (const p of items) {
      score += (core.has(p.id) ? 3 : 0) + jitter.get(p.id)! * (q.rules.length ? 2.5 : 4);
      if (q.sale && p.old) score += 4;
      if (q.cheap) score -= p.price * 0.5;
    }
    if (!q.rules.length) {
      score += new Set(items.map((p) => p.cat)).size * 2;
      // yalnız büdcə yazılıbsa, ondan yaxşı istifadə olunsun
      if (q.budget !== null && !q.cheap) score += (sum / q.budget) * 10;
    }
    return score;
  }, q.budget);

  if (!set.length) return { text: voice.tooLow(money(Math.min(...pool.map((p) => p.price)))), ids: [], query: q };

  const sum = set.reduce((s, p) => s + p.price, 0);
  const topic = q.rules.find((r) => r.topic)?.topic;
  const covered = q.rules.every((r) => set.some((p) => r.ids.includes(p.id)));
  const summary = q.budget !== null ? T.budget(money(sum), money(q.budget), money(q.budget - sum)) : T.total(money(sum));
  return {
    text: topic ? voice.topics[topic] : voice.found[Math.floor(Math.random() * voice.found.length)],
    note: covered ? summary : `${T.missed} ${summary}`,
    ids: set.map((p) => p.id),
    query: q
  };
}

/** last – əvvəlki tövsiyə (sorğusu və göstərilən məhsullar) */
export function answer(message: string, who: MascotId, last?: Reply): Reply {
  const voice = VOICES[who];
  const { query, text, words } = parse(message);
  const wants = query.budget !== null || query.rules.length > 0 || query.sale || query.cheap;

  if (last?.query && has(['basqa', 'diger', '=yene'], text, words) && !query.rules.length) {
    return recommend({ ...last.query, budget: query.budget ?? last.query.budget }, who, last.ids);
  }

  if (wants) {
    // "səhər yeməyi" → "15 manat" (və ya əksinə): iki mesaj bir sorğu kimi birləşir
    const prev = last?.query;
    if (prev) {
      // yalnız büdcə yazılıb (başqa söz yoxdur) – əvvəlki istəyə tətbiq olunur
      if (query.budget !== null && words.every((w) => BUDGET_WORDS.test(w)) && prev.budget === null) query.rules = prev.rules;
      else if (query.budget === null && query.rules.length && !prev.rules.length) query.budget = prev.budget;
    }
    return recommend(query, who, []);
  }

  const help = SUPPORT.find((s) => has(s.keys, text, words));
  if (help) return { text: help.text, ids: [], link: help.link };
  if (has(['salam', 'hello', '=hi', 'necesen'], text, words)) return { text: voice.hello, ids: [] };
  if (has(['sagol', 'tesekkur', 'cox sag', '=sag'], text, words)) return { text: voice.thanks, ids: [] };
  if (has(['teklif', 'tovsiye', 'meslehet', 'ne alim'], text, words)) return recommend(query, who, last?.ids ?? []);
  return { text: voice.unknown, ids: [] };
}

export const priceOf = (ids: readonly string[]): number => ids.reduce((s, id) => s + PRODUCT_BY_ID[id].price, 0);
