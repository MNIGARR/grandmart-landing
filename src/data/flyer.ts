/**
 * Rəqəmsal endirim jurnalı (flayer): brendlər, filiallar, endirimli məhsullar, kampaniya və "gizli məhsul" oyunu.
 * Hər filialın sabit ünvanı var: /jurnal/<filial-id>. Mağazadakı QR kod həmin ünvanı açır.
 * Kampaniyanın tarixləri hər həftə özü yenilənir (cümə – bazar), məhsullar və qiymətlər bu fayldadır.
 */

export type FlyerBrandId = 'grandmart' | 'bolmart' | 'megastore';

export interface FlyerTheme {
  primary: string;
  primaryInk: string;
  dark: string;
  accent: string;
  accentInk: string;
  soft: string;
  /** başlıqdakı bulanıq işıqların rəngləri */
  deco: readonly string[];
}

/** Başlıqdakı maskot: gövdə şəkli + üstündə yellənən sikkə və faiz işarələri (x, y, w – faizlə) */
export interface HeroArt {
  w: number;
  h: number;
  sprites: readonly { src: string; kind: 'coin' | 'pct'; x: number; y: number; w: number }[];
}

export interface FlyerBrand {
  id: FlyerBrandId;
  name: string;
  logo: string;
  tagline: string;
  theme: FlyerTheme;
  hero: HeroArt;
}

export interface FlyerBranch {
  id: string;
  brandId: FlyerBrandId;
  name: string;
  city: string;
  address: string;
  /** kassa sistemindəki filial kodu */
  code: string;
}

export interface FlyerProduct {
  id: string;
  barcode: string;
  code: string;
  /** kassa sistemindəki ad (böyük hərflə, qısaltmalarla) – ekranda lib/flyer/names.ts ilə səliqəyə salınır */
  name: string;
  newPrice: number;
  oldPrice: number;
  image?: string;
}

export interface FlyerCampaign {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  startDate: string;
  endDate: string;
  branchIds: readonly string[];
  products: readonly FlyerProduct[];
}

/** Gizli məhsul: müştəri rəflərdə barkodunu tapıb skan edir, kassadan pulsuz götürür */
export interface HiddenDrop {
  id: string;
  product: FlyerProduct;
  clue: string;
  /** hər filialda neçə hədiyyə var */
  limit: number;
  branchIds: readonly string[];
}

const DIR = '/jurnal';

export const FLYER_BRANDS: readonly FlyerBrand[] = [
  {
    id: 'grandmart',
    name: 'Grandmart',
    logo: `${DIR}/brands/grandmart.png`,
    tagline: 'Hər gün daha sərfəli',
    theme: { primary: '#00737f', primaryInk: '#ffffff', dark: '#073f46', accent: '#d31677', accentInk: '#ffffff', soft: '#eef7f6', deco: ['#84b441', '#d98326', '#009a84', '#d42a27', '#d31677'] },
    hero: {
      w: 925, h: 848,
      sprites: [
        { src: 'sprite-0.webp', kind: 'pct', x: 36.54, y: 78.3, w: 19.03 },
        { src: 'sprite-1.webp', kind: 'coin', x: 5.41, y: 6.6, w: 15.78 },
        { src: 'sprite-2.webp', kind: 'coin', x: 68.97, y: 73.11, w: 16.22 },
        { src: 'sprite-3.webp', kind: 'coin', x: 84.97, y: 4.95, w: 15.03 },
        { src: 'sprite-4.webp', kind: 'coin', x: 82.16, y: 53.54, w: 13.19 }
      ]
    }
  },
  {
    id: 'bolmart',
    name: 'Bolmart',
    logo: `${DIR}/brands/bolmart.png`,
    tagline: 'Bol seçim, bol endirim',
    theme: { primary: '#2e8f3e', primaryInk: '#ffffff', dark: '#0e4f53', accent: '#e52427', accentInk: '#ffffff', soft: '#f0f7ef', deco: ['#3a9a47', '#e52427', '#0e5a5e'] },
    hero: {
      w: 929, h: 858,
      sprites: [
        { src: 'sprite-0.webp', kind: 'pct', x: 36.6, y: 77.62, w: 19.38 },
        { src: 'sprite-1.webp', kind: 'coin', x: 5.38, y: 6.99, w: 16.15 },
        { src: 'sprite-2.webp', kind: 'coin', x: 68.68, y: 72.73, w: 16.58 },
        { src: 'sprite-3.webp', kind: 'coin', x: 84.82, y: 5.36, w: 15.18 }
      ]
    }
  },
  {
    id: 'megastore',
    name: 'Megastore',
    logo: `${DIR}/brands/megastore.png`,
    tagline: 'Xidməti seçin',
    theme: { primary: '#e31e24', primaryInk: '#ffffff', dark: '#9e1015', accent: '#ffe100', accentInk: '#1a1a1a', soft: '#fff7f2', deco: ['#e31e24', '#ffe100'] },
    hero: {
      w: 1236, h: 1210,
      sprites: [
        { src: 'sprite-0.webp', kind: 'pct', x: 24.43, y: 1.32, w: 22.49 },
        { src: 'sprite-1.webp', kind: 'pct', x: 37.54, y: 78.02, w: 19.26 },
        { src: 'sprite-2.webp', kind: 'pct', x: 83.66, y: 29.75, w: 16.34 },
        { src: 'sprite-3.webp', kind: 'coin', x: 5.83, y: 6.28, w: 15.53 },
        { src: 'sprite-4.webp', kind: 'coin', x: 72.65, y: 73.06, w: 15.7 },
        { src: 'sprite-5.webp', kind: 'coin', x: 0, y: 26.12, w: 11.97 },
        { src: 'sprite-6.webp', kind: 'coin', x: 0, y: 48.93, w: 13.59 },
        { src: 'sprite-7.webp', kind: 'coin', x: 86.57, y: 53.06, w: 12.62 }
      ]
    }
  }
];

export const heroDir = (brand: FlyerBrand) => `${DIR}/hero/${brand.id}/`;

export const FLYER_BRANCHES: readonly FlyerBranch[] = [
  { id: 'gm-nerimanov', brandId: 'grandmart', name: 'Nərimanov', city: 'Bakı', address: 'Ə. Rəcəbli küç. 12', code: 'GM-NRM' },
  { id: 'gm-28may', brandId: 'grandmart', name: '28 May', city: 'Bakı', address: 'Bülbül pr. 41', code: 'GM-28M' },
  { id: 'gm-genclik', brandId: 'grandmart', name: 'Gənclik', city: 'Bakı', address: 'Ataturk pr. 7', code: 'GM-GNC' },
  { id: 'gm-xirdalan', brandId: 'grandmart', name: 'Xırdalan', city: 'Abşeron', address: 'H. Əliyev pr. 18', code: 'GM-XRD' },
  { id: 'gm-sumqayit', brandId: 'grandmart', name: 'Sumqayıt', city: 'Sumqayıt', address: 'Sülh küç. 3', code: 'GM-SMQ' },
  { id: 'gm-gence', brandId: 'grandmart', name: 'Gəncə', city: 'Gəncə', address: 'Atatürk pr. 220', code: 'GM-GNJ' },
  { id: 'bm-yasamal', brandId: 'bolmart', name: 'Yasamal', city: 'Bakı', address: 'Ş. Mehdiyev küç. 44', code: 'BM-YSM' },
  { id: 'bm-ehmedli', brandId: 'bolmart', name: 'Əhmədli', city: 'Bakı', address: 'Ə. Quliyev küç. 9', code: 'BM-EHM' },
  { id: 'bm-masazir', brandId: 'bolmart', name: 'Masazır', city: 'Abşeron', address: 'Masazır qəs., Mərkəz', code: 'BM-MSZ' },
  { id: 'bm-quba', brandId: 'bolmart', name: 'Quba', city: 'Quba', address: 'H. Əliyev pr. 77', code: 'BM-QBA' },
  { id: 'ms-nerimanov', brandId: 'megastore', name: 'Nərimanov', city: 'Bakı', address: 'Təbriz küç. 56', code: 'MS-NRM' },
  { id: 'ms-xetai', brandId: 'megastore', name: 'Xətai', city: 'Bakı', address: 'Babək pr. 23', code: 'MS-XTI' },
  { id: 'ms-sumqayit', brandId: 'megastore', name: 'Sumqayıt', city: 'Sumqayıt', address: '9-cu mkr., Nizami küç.', code: 'MS-SMQ' },
  { id: 'ms-lenkeran', brandId: 'megastore', name: 'Lənkəran', city: 'Lənkəran', address: 'Mərkəzi bazar yanı', code: 'MS-LNK' }
];

/** Menyudakı "Rəqəmsal jurnal" bu filialı açır */
export const DEFAULT_BRANCH = 'ms-nerimanov';

const product = (barcode: string, code: string, name: string, newPrice: number, oldPrice: number): FlyerProduct =>
  ({ id: barcode, barcode, code, name, newPrice, oldPrice, image: `${DIR}/products/${barcode}.webp` });

export const FLYER_PRODUCTS: readonly FlyerProduct[] = [
  product('4008460245524', '038145', 'KOLBASA KAMAR PIZZA 250QR', 13.99, 16.95),
  product('9415007058205', '064708', 'YAG KERE ANCHOR 380QR', 8.95, 10.5),
  product('4690388111250', '081935', 'CIPSI LAYS 140QR XAMA GOYERTI', 2.99, 3.89),
  product('4810729019056', '051486', 'XAMA BELOUS 26% 350QR', 2.99, 4),
  product('5449000061768', '007196', 'COCA COLA 2L ZERO PL', 1.7, 2.3),
  product('8001090767264', '015318', 'YUYUCU TOZ ARIEL 3KQ AVT COLOR', 9.89, 24.79),
  product('8001480021907', '014886', 'ACE NORMAL 1 L', 2.59, 3.39),
  product('4870206411612', '030940', 'YOGURT AKTIVIA ICMELI 260QR CIYELEK', 1.99, 2.29),
  product('4760060611412', '058087', 'YAG FINAL METBEX 1KQ', 5.99, 7.26),
  product('4760031100426', '006146', 'LIMONAD QIZIL QUYU 1.5L TERXUN PL', 1.59, 2.1)
];

/** Oyun və xal qaydaları */
export const FLYER_SETTINGS = {
  /** dostun hər yeni (unikal cihazdan) skanı üçün xal */
  pointsPerScan: 1,
  /** neçə xal = 1 ₼ Ozio balansı */
  pointsPerAzn: 100,
  /** boş qalsa, Ozio tətbiqi cihaza görə (Android intent / App Store) açılır */
  ozioLink: ''
} as const;

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Bu həftənin cümə–bazar günləri (bazar ertəsindən cüməyə qədər – qarşıdakı həftə sonu) */
function weekendOf(now: Date): [string, string] {
  const fri = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = fri.getDay(); // 0 – bazar
  fri.setDate(fri.getDate() + (day === 0 ? -2 : day === 6 ? -1 : 5 - day));
  const sun = new Date(fri);
  sun.setDate(fri.getDate() + 2);
  return [iso(fri), iso(sun)];
}

const ALL_BRANCHES = FLYER_BRANCHES.map((b) => b.id);

/** Filialda hazırda gedən kampaniya (bütün filiallarda eyni həftə sonu endirimləri) */
export function activeCampaign(branchId: string, now: Date = new Date()): FlyerCampaign | undefined {
  if (!ALL_BRANCHES.includes(branchId)) return undefined;
  const [startDate, endDate] = weekendOf(now);
  return { id: `c-${startDate}`, title: 'Həftəsonu endirimləri', startDate, endDate, branchIds: ALL_BRANCHES, products: FLYER_PRODUCTS };
}

export const HIDDEN_DROP: HiddenDrop = {
  id: 'drop-1',
  product: FLYER_PRODUCTS.find((p) => p.barcode === '4690388111250') ?? FLYER_PRODUCTS[0],
  clue: 'Bu məhsulu hər gün almasaq da, ayda ən azı bir dəfə alırıq. Onun rəfinə yaxşı bax 👀',
  limit: 10,
  branchIds: ALL_BRANCHES
};

export const findBranch = (id: string) => FLYER_BRANCHES.find((b) => b.id === id);
export const brandOf = (id: FlyerBrandId | undefined) => FLYER_BRANDS.find((b) => b.id === id) ?? FLYER_BRANDS[0];
export const branchUrlPath = (id: string) => `${DIR}/${id}`;
