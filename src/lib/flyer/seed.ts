import {
  FLYER_BRANCHES, FLYER_PRODUCTS,
  type FlyerCampaign, type FlyerProduct, type HiddenDrop
} from '@/data/flyer';
import { discount, seeded } from './format';
import type { Claim, Feedback, FlyerEvent, Referral } from './store';

/*
 * Nümunə (demo) məlumat: ilk kampaniyalar, xal QR sahibləri, skan tarixçəsi, hədiyyələr, rəylər.
 * Hamısı "week" – cari həftəsonunun cüməsi (YYYY-MM-DD) – üzərində qurulur, ona görə panel heç vaxt köhnəlmir.
 * Təsadüfi görünür, amma eyni həftə üçün həmişə eyni nəticəni verir.
 */

const DAY = 864e5;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (day: string, time = '00:00') => Date.parse(`${day}T${time}:00`);
const shift = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
};

/** Bu həftənin cüməsi (bazar ertəsindən cüməyə qədər – qarşıdakı həftəsonu) */
export function currentWeek(now: Date = new Date()): string {
  const day = now.getDay(); // 0 – bazar
  return shift(iso(now), day === 0 ? -2 : day === 6 ? -1 : 5 - day);
}

const ALL = FLYER_BRANCHES.map((b) => b.id);

function sample(seed: number, n: number): FlyerProduct[] {
  const rand = seeded(seed);
  return FLYER_PRODUCTS.map((p) => ({ p, k: rand() }))
    .sort((a, b) => a.k - b.k)
    .slice(0, n)
    .map(({ p }) => ({ ...p, newPrice: Math.max(0.49, Math.round((p.oldPrice * (0.9 - rand() * 0.3) - 0.01) * 100) / 100) }));
}

function buildCampaigns(week: string): FlyerCampaign[] {
  return [0, -7, -14].map((offset, i) => {
    const start = shift(week, offset);
    return {
      id: `c-${start}`,
      title: 'Həftəsonu endirimləri',
      startDate: start,
      endDate: shift(start, 2),
      branchIds: ALL,
      products: i === 0 ? FLYER_PRODUCTS : sample(1120 - i * 7, 8 - i),
      status: i === 0 ? 'published' : 'archived',
      createdAt: at(shift(start, -2), '10:12'),
      publishedAt: at(shift(start, -1), '09:00')
    };
  });
}

let campaignCache: { week: string; list: FlyerCampaign[] } | undefined;
export function seedCampaigns(week: string): FlyerCampaign[] {
  if (campaignCache?.week !== week) campaignCache = { week, list: buildCampaigns(week) };
  return campaignCache.list;
}

const FIRST = ['Babək'];
const LAST = ['Əliyev', 'Məmmədov', 'Quliyev', 'Rzayev', 'Hüseynov', 'İsmayılov', 'Kərimov', 'Həsənov', 'Nəsirov', 'Abbasov'];
const OPERATORS = ['50', '51', '55', '70', '77', '99', '10'];

/** Nömrədən sabit demo ad */
export function demoName(phone: string): string {
  let h = 0;
  for (const c of phone) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${FIRST[h % FIRST.length]} ${LAST[(h >>> 5) % LAST.length]}`;
}

export function refCode(rand: () => number): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = 'OZ';
  for (let i = 0; i < 6; i++) c += abc[Math.floor(rand() * abc.length)];
  return c;
}

export function seedReferrals(week: string): Referral[] {
  const rand = seeded(42);
  const [, prev, older] = seedCampaigns(week);
  return FLYER_BRANCHES.flatMap((b) =>
    Array.from({ length: 2 + Math.floor(rand() * 3) }, () => {
      const phone = `+994${OPERATORS[Math.floor(rand() * OPERATORS.length)]}${1e6 + Math.floor(rand() * 8999999)}`;
      return {
        code: refCode(rand),
        phone,
        name: demoName(phone),
        branchId: b.id,
        campaignId: rand() < 0.6 ? prev.id : older.id,
        deviceId: `seed-dev-${Math.floor(rand() * 1e9)}`,
        createdAt: at(shift(week, -14), '12:00') + Math.floor(rand() * 9 * DAY)
      };
    })
  );
}

export function seedDrop(week: string): HiddenDrop {
  return {
    id: 'drop-1',
    product: FLYER_PRODUCTS.find((p) => p.barcode === '4690388111250') ?? FLYER_PRODUCTS[0],
    clue: 'Bu məhsulu hər gün almasaq da, ayda ən azı bir dəfə alırıq. Onun rəfinə yaxşı bax 👀',
    limit: 10,
    branchIds: ALL,
    active: true,
    createdAt: at(shift(week, -9), '09:00')
  };
}

export function seedClaims(week: string): Claim[] {
  const rand = seeded(2026);
  return ALL.flatMap((branchId) =>
    Array.from({ length: Math.floor(rand() * 5) }, () => {
      const t = at(shift(week, -8), '10:00') + Math.floor(rand() * 3 * DAY);
      return {
        code: `G-${Math.floor(1000 + rand() * 8999)}`,
        dropId: 'drop-1',
        branchId,
        deviceId: `seed-claim-${Math.floor(rand() * 1e9)}`,
        t,
        redeemedAt: rand() < 0.7 ? t + Math.floor(rand() * 40 * 6e4) : undefined
      };
    })
  );
}

const NOTES: readonly [number, string][] = [
  [5, 'Kassirlər çox nəzakətli idi, növbə də az idi. Təşəkkürlər!'],
  [4, 'Endirimlər yaxşıdır, amma meyvə bölməsində bəzi qiymət etiketləri yox idi.'],
  [5, 'QR ilə endirimlərə baxmaq çox rahatdır, artıq kağız flayer axtarmıram.'],
  [3, 'Parkovka dolu idi, maşını qoymaq çətin oldu.'],
  [2, 'Süd məhsulları rəfində bir neçə məhsulun müddəti az qalmışdı.'],
  [5, 'Gizli məhsulu tapdım, uşaqlar çox sevindi 😄'],
  [4, 'Təmiz və səliqəli mağazadır. Səbətlər bir az azdır.'],
  [1, 'Kassada 15 dəqiqə gözlədim, cəmi iki kassa işləyirdi.'],
  [5, 'Yeni çörək bölməsi əladır!']
];

export function seedFeedback(week: string): Feedback[] {
  const rand = seeded(77);
  return NOTES.map(([rating, note], i) => ({
    id: `fb-seed-${i}`,
    branchId: ALL[Math.floor(rand() * ALL.length)],
    t: at(shift(week, -10), '09:00') + Math.floor(rand() * 5.5 * DAY),
    rating,
    note,
    attachments: [],
    deviceId: `seed-fb-${i}`,
    seen: rand() < 0.5
  }));
}

const CITY_WEIGHT: Record<string, number> = { 'Bakı': 1.25, 'Abşeron': 0.85, 'Sumqayıt': 0.9, 'Gəncə': 0.75, 'Quba': 0.55, 'Lənkəran': 0.5 };
/** günün saatları üzrə aktivlik */
const HOURS = [0, 0, 0, 0, 0, 0, 0, 0.2, 0.5, 0.9, 1.2, 1.4, 1.9, 2, 1.6, 1.2, 1.2, 1.5, 2.1, 2.4, 2.2, 1.6, 0.8, 0.3];

function pick<T>(rand: () => number, items: readonly T[], weights: readonly number[]): T {
  let left = rand() * weights.reduce((n, w) => n + w, 0);
  for (let i = 0; i < items.length; i++) {
    left -= weights[i];
    if (left <= 0) return items[i];
  }
  return items[items.length - 1];
}

function buildHistory(week: string): FlyerEvent[] {
  const rand = seeded(7);
  const refs = seedReferrals(week);
  const [now0, prev, older] = seedCampaigns(week);
  const now = Date.now();
  const hours = HOURS.map((_, i) => i);
  const out: FlyerEvent[] = [];
  for (let day = shift(week, -15); at(day) < now; day = shift(day, 1)) {
    const c = day >= shift(now0.startDate, -1) ? now0 : day >= shift(prev.startDate, -1) ? prev : older;
    const boost = day >= c.startDate && day <= c.endDate ? 1.9 : day === shift(c.startDate, -1) ? 1.3 : 0.8;
    const weights = c.products.map((p) => 1 + discount(p) / 12);
    for (const b of FLYER_BRANCHES) {
      const own = refs.filter((r) => r.branchId === b.id);
      const city = CITY_WEIGHT[b.city] ?? 0.6;
      const scans = Math.round((22 + rand() * 28) * city * boost);
      const devices = Math.max(4, Math.round(scans * 0.78));
      for (let i = 0; i < scans; i++) {
        const t = at(day) + pick(rand, hours, HOURS) * 36e5 + Math.floor(rand() * 36e5);
        const base = { branchId: b.id, campaignId: c.id, deviceId: `s-${b.id}-${Math.floor(rand() * (devices + 420 * city))}` };
        const push = (e: Partial<FlyerEvent> & Pick<FlyerEvent, 't' | 'type'>) => { if (e.t <= now) out.push({ ...base, ...e }); };
        if (own.length > 0 && rand() < 0.13) {
          const ref = own[Math.floor(rand() * own.length)].code;
          if (rand() < 0.09) push({ t, type: 'ref_rejected', ref, reason: rand() < 0.7 ? 'duplicate' : 'self' });
          else push({ t, type: 'ref_scan', ref });
          push({ t, type: 'scan', source: 'ref', ref });
        } else push({ t, type: 'scan', source: 'branch' });
        if (rand() < 0.32) push({ t: t + 2e4, type: 'flyer_view' });
        if (rand() < 0.46) {
          const adds = 1 + Math.floor(rand() * 3);
          for (let k = 0; k < adds; k++) {
            push({ t: t + 4e4 + k * 15e3, type: 'cart_add', productId: pick(rand, c.products, weights).id, qty: rand() < 0.25 ? 2 : 1 });
          }
          if (rand() < 0.34) push({ t: t + 12e4, type: 'kassa_qr' });
          else if (rand() < 0.27) push({ t: t + 12e4, type: 'ozio_open' });
        }
        if (rand() < 0.035) push({ t: t + 9e4, type: 'ozio_verify' });
      }
    }
  }
  return out;
}

let historyCache: { week: string; list: FlyerEvent[] } | undefined;
/** Nümunə skan tarixçəsi – yalnız admin panelində lazımdır, ona görə ilk istifadədə yaradılır */
export function seedHistory(week: string): FlyerEvent[] {
  if (historyCache?.week !== week) historyCache = { week, list: buildHistory(week) };
  return historyCache.list;
}
