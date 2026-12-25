import type { FlyerProduct } from '@/data/flyer';

/* Excel/CSV faylından kampaniya məhsulları: sütunlar adına görə avtomatik tanınır, səhv sətirlər işarələnir */

export type Column = 'barcode' | 'code' | 'name' | 'newPrice' | 'oldPrice' | 'market' | 'branch' | 'date';

export const COLUMNS: Record<Column, string> = {
  barcode: 'Barkod', code: 'Məhsul kodu', name: 'Məhsul adı', newPrice: 'Yeni qiymət',
  oldPrice: 'Köhnə qiymət', market: 'Market', branch: 'Filial', date: 'Tarix'
};
export const COLUMN_KEYS = Object.keys(COLUMNS) as Column[];
export const REQUIRED: readonly Column[] = ['barcode', 'name', 'newPrice', 'oldPrice'];

const ALIASES: Record<Column, readonly string[]> = {
  barcode: ['barkod', 'barcode', 'shtrixkod', 'strixkod'],
  code: ['mehsulkodu', 'kod', 'code', 'productcode', 'mehsulkod'],
  name: ['mehsuladi', 'ad', 'name', 'productname', 'mehsul'],
  newPrice: ['yenisatisqiymeti', 'yeniqiymet', 'newprice', 'endirimliqiymet', 'kampaniyaqiymeti'],
  oldPrice: ['aktivsatisqiymeti', 'kohneqiymet', 'oldprice', 'satisqiymeti', 'qiymet'],
  market: ['market', 'brend', 'brand', 'magaza'],
  branch: ['branch', 'filial'],
  date: ['tarix', 'date', 'muddet']
};

const LATIN: Record<string, string> = { ə: 'e', ı: 'i', ö: 'o', ü: 'u', ş: 's', ç: 'c', ğ: 'g' };
/** "Məhsul  Adı" → "mehsuladi" */
export const normalize = (t: string) => t.toLowerCase().replace(/[əıöüşçğ]/g, (c) => LATIN[c]).replace(/[^a-z0-9]/g, '');

export type Mapping = Partial<Record<Column, number>>;
export interface Sheet { headers: string[]; rows: string[][]; mapping: Mapping }

export async function readSheet(data: ArrayBuffer): Promise<Sheet> {
  const XLSX = await import('xlsx');
  const book = XLSX.read(data, { type: 'array' });
  const sheet = book.Sheets[book.SheetNames[0]];
  if (!sheet) throw new Error('Faylda cədvəl tapılmadı');
  const table = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: '' })
    // uzun barkod Excel-də ədəd ola bilər: 4.69e12 yox, tam rəqəmlər lazımdır
    .map((row) => Array.from(row, (v) => (typeof v === 'number' && Number.isInteger(v) && v > 1e6 ? v.toFixed(0) : String(v ?? '')).trim()));
  const head = table.findIndex((r) => r.filter(Boolean).length >= 3);
  const headers = table[head] ?? [];
  const rows = head < 0 ? [] : table.slice(head + 1).filter((r) => r.some(Boolean));

  const names = headers.map(normalize);
  const mapping: Mapping = {};
  for (const c of COLUMN_KEYS) {
    const i = names.findIndex((n) => ALIASES[c].includes(n));
    if (i >= 0) mapping[c] = i;
  }
  for (const c of COLUMN_KEYS) {
    if (mapping[c] !== undefined) continue;
    const used = new Set(Object.values(mapping));
    const i = names.findIndex((n, k) => !used.has(k) && ALIASES[c].some((a) => a.length > 3 && n.includes(a)));
    if (i >= 0) mapping[c] = i;
  }
  return { headers, rows, mapping };
}

const price = (v: string) => {
  const n = parseFloat(v.replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
};

/** product null – sətir atılır; issues dolu, product var – yalnız xəbərdarlıq */
export interface ParsedRow { product: FlyerProduct | null; issues: string[] }

export function parseRows({ rows, mapping }: Sheet): ParsedRow[] {
  const seen = new Set<string>();
  return rows.map((row) => {
    const get = (c: Column) => { const i = mapping[c]; return i === undefined ? '' : (row[i] ?? ''); };
    const barcode = get('barcode').replace(/\.0$/, '');
    const name = get('name').replace(/\s+/g, ' ');
    const newPrice = price(get('newPrice'));
    const oldPrice = price(get('oldPrice'));
    const errors: string[] = [];
    if (!barcode) errors.push('Barkod yoxdur');
    if (!name) errors.push('Ad yoxdur');
    if (!(newPrice > 0)) errors.push('Yeni qiymət səhvdir');
    if (!(oldPrice > 0)) errors.push('Köhnə qiymət səhvdir');
    if (barcode && seen.has(barcode)) errors.push('Təkrar barkod');
    seen.add(barcode);
    if (errors.length) return { product: null, issues: errors };
    return {
      product: { id: barcode, barcode, code: get('code'), name, newPrice, oldPrice },
      issues: newPrice >= oldPrice ? ['Endirim yoxdur (yeni ≥ köhnə)'] : []
    };
  });
}

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const iso = (y: string | number, m: string | number, d: string) => `${y}-${String(m).padStart(2, '0')}-${d.padStart(2, '0')}`;

/** "27-29.11.2026", "30.11.2026-02.12.2026" və ya "27-29 NOYABR" */
export function parseDates(text: string): { start: string; end: string } | null {
  let m = text.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})\s*[-–]\s*(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (m) return { start: iso(m[3], m[2], m[1]), end: iso(m[6], m[5], m[4]) };
  m = text.match(/(\d{1,2})\s*[-–]\s*(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (m) return { start: iso(m[4], m[3], m[1]), end: iso(m[4], m[3], m[2]) };
  const low = text.toLowerCase();
  for (const [i, name] of MONTHS.entries()) {
    m = low.match(new RegExp(`(\\d{1,2})\\s*[-–]\\s*(\\d{1,2})\\s*${name}`));
    if (m) { const y = new Date().getFullYear(); return { start: iso(y, i + 1, m[1]), end: iso(y, i + 1, m[2]) }; }
  }
  return null;
}
