'use client';

import { useSyncExternalStore } from 'react';
import {
  DEFAULT_SETTINGS, FLYER_BRANCHES,
  type FlyerBranch, type FlyerCampaign, type FlyerSettings, type HiddenDrop
} from '@/data/flyer';
import { createPersistedStore } from '@/lib/persisted-store';
import { readStorage, writeStorage } from '@/lib/storage';
import { seeded, uid } from './format';
import { currentWeek, demoName, refCode, seedCampaigns, seedClaims, seedDrop, seedFeedback, seedHistory, seedReferrals } from './seed';

/*
 * Rəqəmsal jurnalın brauzerdə saxlanan vəziyyəti: kampaniyalar, filiallar, səbətlər, xal QR-ları (referal),
 * gizli məhsul, rəylər, ayarlar. Müştəri səhifələri və admin paneli (/jurnal/admin) eyni anbardan oxuyur.
 * DİQQƏT: server yoxdur – Ozio yoxlaması, SMS kodu və xal köçürmə demo kimi simulyasiya olunur (orijinal demo kimi).
 * Real inteqrasiyada yalnız bu fayldakı async funksiyaların içi dəyişir.
 */

export type EventType = 'scan' | 'flyer_view' | 'cart_add' | 'kassa_qr' | 'ozio_open' | 'ozio_verify' | 'ref_scan' | 'ref_rejected';

export interface FlyerEvent {
  t: number;
  deviceId: string;
  type: EventType;
  branchId: string;
  campaignId: string;
  source?: 'branch' | 'ref';
  ref?: string;
  reason?: 'self' | 'duplicate';
  productId?: string;
  qty?: number;
}
export interface CartLine { productId: string; qty: number }
export interface Referral { code: string; phone: string; name: string; branchId: string; campaignId: string; deviceId: string; createdAt: number }
export interface Claim { code: string; dropId: string; branchId: string; deviceId: string; t: number; redeemedAt?: number }
export interface Attachment { key: string; kind: 'image' | 'video'; name: string; size: number }
export interface Feedback { id: string; branchId: string; t: number; rating: number; note: string; attachments: Attachment[]; deviceId: string; seen: boolean }
export interface Conversion { phone: string; points: number; azn: number; t: number }
export interface OzioAccount { phone: string; name: string; maskedName: string }

export interface FlyerState {
  /** yaddaşın versiyası: köhnə yaddaşa nümunə məlumat bir dəfə əlavə olunur */
  version: number;
  /** nümunə məlumatın həftəsi; null – kampaniyalara toxunulmayıb, tarixlər hər həftə özü yenilənir */
  week: string | null;
  campaigns: FlyerCampaign[] | null;
  branches: readonly FlyerBranch[];
  drops: HiddenDrop[];
  settings: FlyerSettings;
  carts: Record<string, CartLine[]>;
  /** statistika üçün son hadisələr (admin paneli üçün saxlanılır, sayı məhduddur) */
  events: FlyerEvent[];
  /** bu cihazda yaradılmış xal QR-ları */
  referrals: Referral[];
  /** filial → mənim xal kodum */
  myRefs: Record<string, string>;
  /** "cihaz|kod" – eyni cihazdan təkrar skan sayılmasın */
  refSeen: string[];
  /** kod → qəbul olunan / rədd edilən skanlar */
  refStats: Record<string, { ok: number; rejected: number }>;
  claims: Claim[];
  feedback: Feedback[];
  conversions: Conversion[];
}

const VERSION = 2;
/** localStorage dolmasın: yalnız son hadisələr saxlanılır */
const MAX_EVENTS = 4000;

function fresh(): FlyerState {
  const week = currentWeek();
  return {
    version: VERSION, week: null, campaigns: null, branches: FLYER_BRANCHES, drops: [seedDrop(week)], settings: DEFAULT_SETTINGS,
    carts: {}, events: [], referrals: seedReferrals(week), myRefs: {}, refSeen: [], refStats: {},
    claims: seedClaims(week), feedback: seedFeedback(week), conversions: []
  };
}
const EMPTY = fresh();

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function sanitize(raw: unknown): FlyerState {
  if (!isObj(raw)) return EMPTY;
  const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
  const rec = <T,>(v: unknown) => (isObj(v) ? (v as Record<string, T>) : {});
  const s = {
    version: VERSION,
    week: typeof raw.week === 'string' ? raw.week : null,
    campaigns: Array.isArray(raw.campaigns) ? (raw.campaigns as FlyerCampaign[]) : null,
    branches: Array.isArray(raw.branches) ? (raw.branches as FlyerBranch[]) : EMPTY.branches,
    drops: Array.isArray(raw.drops) ? (raw.drops as HiddenDrop[]) : EMPTY.drops,
    settings: { ...DEFAULT_SETTINGS, ...rec(raw.settings) } as FlyerSettings,
    carts: rec<CartLine[]>(raw.carts),
    events: arr<FlyerEvent>(raw.events),
    referrals: arr<Referral>(raw.referrals),
    myRefs: rec<string>(raw.myRefs),
    refSeen: arr<string>(raw.refSeen),
    refStats: rec<{ ok: number; rejected: number }>(raw.refStats),
    claims: arr<Claim>(raw.claims),
    feedback: arr<Feedback>(raw.feedback),
    conversions: arr<Conversion>(raw.conversions)
  };
  if (raw.version === VERSION) return s;
  return { ...s, referrals: [...s.referrals, ...EMPTY.referrals], claims: [...EMPTY.claims, ...s.claims], feedback: [...s.feedback, ...EMPTY.feedback] };
}

const store = createPersistedStore<FlyerState>('jurnal', EMPTY, sanitize);

export function useFlyerState(): FlyerState {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

const getState = () => store.getSnapshot();
const update = (fn: (s: FlyerState) => Partial<FlyerState>) => store.set((s) => ({ ...s, ...fn(s) }));
const withEvents = (s: FlyerState, ...e: FlyerEvent[]) => [...s.events, ...e].slice(-MAX_EVENTS);

/** crypto.randomUUID yalnız https/localhost-da var – yerli şəbəkədən (http://192.168…) açanda ehtiyat id */
export const randomId = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : uid() + uid());

/** Bu brauzerin daimi id-si (unikal cihaz sayılır) */
export function deviceId(): string {
  let id = readStorage<string>('jurnal-device', '');
  if (!id) {
    id = `d-${randomId()}`;
    writeStorage('jurnal-device', id);
  }
  return id;
}

export function logEvent(e: Omit<FlyerEvent, 't' | 'deviceId'>) {
  const ev: FlyerEvent = { t: Date.now(), deviceId: deviceId(), ...e };
  update((s) => ({ events: withEvents(s, ev) }));
}

/* ---------- Kampaniyalar ---------- */

const weekOf = (s: FlyerState) => s.week ?? currentWeek();

export const campaignsOf = (s: FlyerState): FlyerCampaign[] => s.campaigns ?? seedCampaigns(weekOf(s));

/** Filialda hazırda yayımda olan kampaniya */
export const activeCampaign = (branchId: string, s: FlyerState) =>
  campaignsOf(s).find((c) => c.status === 'published' && c.branchIds.includes(branchId));

const updateCampaigns = (fn: (list: FlyerCampaign[]) => FlyerCampaign[]) => update((s) => ({ week: weekOf(s), campaigns: fn(campaignsOf(s)) }));

export const saveCampaign = (c: FlyerCampaign) =>
  updateCampaigns((list) => (list.some((x) => x.id === c.id) ? list.map((x) => (x.id === c.id ? c : x)) : [c, ...list]));

/** Asinxron yükləmələr üçün: yalnız verilən sahələri ən son vəziyyətin üstünə yazır */
export const patchCampaign = (id: string, fn: (c: FlyerCampaign) => Partial<FlyerCampaign>) =>
  updateCampaigns((list) => list.map((c) => (c.id === id ? { ...c, ...fn(c) } : c)));

/** Yayımlayır (PDF məcburidir). Hər filialda bir aktiv kampaniya olur: digərləri həmin filiallardan çıxarılır */
export const publishCampaign = (id: string) =>
  updateCampaigns((list) => {
    const target = list.find((c) => c.id === id);
    if (!target?.flyerKey) return list;
    return list.map((c) => {
      if (c.id === id) return { ...c, status: 'published', publishedAt: Date.now() };
      if (c.status !== 'published') return c;
      const left = c.branchIds.filter((b) => !target.branchIds.includes(b));
      if (left.length === c.branchIds.length) return c;
      return left.length ? { ...c, branchIds: left } : { ...c, status: 'archived' };
    });
  });

export const unpublishCampaign = (id: string) => patchCampaign(id, () => ({ status: 'archived' }));
export const deleteCampaign = (id: string) => updateCampaigns((list) => list.filter((c) => c.id !== id));

/** Yayımlananda əvəz olunacaq kampaniyalar */
export const conflictsOf = (c: FlyerCampaign, s: FlyerState) =>
  campaignsOf(s).filter((x) => x.id !== c.id && x.status === 'published' && x.branchIds.some((b) => c.branchIds.includes(b)));

/* ---------- Filiallar, ayarlar, statistika ---------- */

export const saveBranch = (b: FlyerBranch) =>
  update((s) => ({ branches: s.branches.some((x) => x.id === b.id) ? s.branches.map((x) => (x.id === b.id ? b : x)) : [...s.branches, b] }));

export function deleteBranch(id: string) {
  updateCampaigns((list) => list.map((c) => ({ ...c, branchIds: c.branchIds.filter((b) => b !== id) })));
  update((s) => ({
    branches: s.branches.filter((b) => b.id !== id),
    drops: s.drops.map((d) => ({ ...d, branchIds: d.branchIds.filter((b) => b !== id) }))
  }));
}

export const saveSettings = (p: Partial<FlyerSettings>) => update((s) => ({ settings: { ...s.settings, ...p } }));
export const resetDemo = () => update(fresh);

/** Nümunə tarixçə + bu brauzerdəki real hadisələr */
export const allEvents = (s: FlyerState): FlyerEvent[] => [...seedHistory(weekOf(s)), ...s.events];

/* ---------- Səbət ---------- */

export function addToCart(branchId: string, productId: string, delta: number, campaignId?: string) {
  update((s) => {
    const lines = [...(s.carts[branchId] ?? [])];
    const i = lines.findIndex((l) => l.productId === productId);
    if (i === -1 && delta > 0) lines.push({ productId, qty: delta });
    else if (i !== -1) {
      const qty = lines[i].qty + delta;
      if (qty <= 0) lines.splice(i, 1);
      else lines[i] = { ...lines[i], qty };
    }
    const events = delta > 0 && campaignId
      ? withEvents(s, { t: Date.now(), deviceId: deviceId(), type: 'cart_add', branchId, campaignId, productId, qty: delta })
      : s.events;
    return { carts: { ...s.carts, [branchId]: lines }, events };
  });
}

export const clearCart = (branchId: string) => update((s) => ({ carts: { ...s.carts, [branchId]: [] } }));

/* ---------- Ozio (simulyasiya) ---------- */

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Ozio hesabını nömrəyə görə tapır. Demo: 0000 ilə bitən nömrələrin hesabı "yoxdur" */
export async function lookupOzio(phone: string): Promise<OzioAccount | null> {
  await wait(900);
  if (phone.endsWith('0000')) return null;
  const name = demoName(phone);
  const [first, last] = name.split(' ');
  return { phone, name, maskedName: `${first} ${last.charAt(0)}.` };
}

let pendingOtp: { phone: string; code: string; at: number } | null = null;

/** SMS kodu "göndərir" və kodu qaytarır – demo ekranın yuxarısında SMS bildirişi kimi göstərilir */
export async function sendOtp(phone: string): Promise<string> {
  await wait(700);
  const code = String(1000 + Math.floor(Math.random() * 9000));
  pendingOtp = { phone, code, at: Date.now() };
  return code;
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  await wait(800);
  return !!pendingOtp && pendingOtp.phone === phone && pendingOtp.code === code && Date.now() - pendingOtp.at < 5 * 60_000;
}

/** Təsdiqlənmiş Ozio hesabı üçün filialın xal QR kodunu yaradır (varsa – köhnəsini qaytarır) */
export function registerReferral(account: OzioAccount, branchId: string, campaignId: string): Referral {
  const found = getState().referrals.find((r) => r.phone === account.phone && r.branchId === branchId);
  if (found) {
    update((s) => ({ myRefs: { ...s.myRefs, [branchId]: found.code } }));
    return found;
  }
  const ref: Referral = {
    code: refCode(seeded(Date.now() & 0xffffffff)),
    phone: account.phone,
    name: account.name,
    branchId,
    campaignId,
    deviceId: deviceId(),
    createdAt: Date.now()
  };
  update((s) => ({
    referrals: [ref, ...s.referrals],
    myRefs: { ...s.myRefs, [branchId]: ref.code },
    events: withEvents(s, { t: Date.now(), deviceId: deviceId(), type: 'ozio_verify', branchId, campaignId })
  }));
  return ref;
}

export type ScanResult = 'ok' | 'self' | 'duplicate';

/**
 * Dostun xal linki (?ref=KOD) ilə açılış: unikal cihazdan ilk skan sayılır, öz kodun və təkrar skan sayılmır.
 * `known` – admin simulyasiyası: cihazın artıq sayıldığı məlumdur.
 */
export function scanReferral(code: string, branchId: string, campaignId: string, device?: string, known = false): ScanResult {
  const dev = device ?? deviceId();
  const s0 = getState();
  const owner = s0.referrals.find((r) => r.code === code);
  const key = `${dev}|${code}`;
  const result: ScanResult = owner && owner.deviceId === dev ? 'self' : known || s0.refSeen.includes(key) ? 'duplicate' : 'ok';
  const base = { t: Date.now(), deviceId: dev, branchId, campaignId, ref: code };
  update((s) => {
    const st = s.refStats[code] ?? { ok: 0, rejected: 0 };
    return {
      // demo skanlarının (sim-…) cihazları yadda saxlanmır – yaddaş dolmasın
      refSeen: result === 'ok' && !dev.startsWith('sim-') ? [...s.refSeen, key] : s.refSeen,
      refStats: { ...s.refStats, [code]: result === 'ok' ? { ...st, ok: st.ok + 1 } : { ...st, rejected: st.rejected + 1 } },
      events: withEvents(
        s,
        result === 'ok' ? { ...base, type: 'ref_scan' } : { ...base, type: 'ref_rejected', reason: result },
        { ...base, type: 'scan', source: 'ref' }
      )
    };
  });
  return result;
}

export function referralStats(code: string, s: FlyerState) {
  const st = s.refStats[code] ?? { ok: 0, rejected: 0 };
  return { ...st, points: st.ok * s.settings.pointsPerScan };
}

/** Nömrənin bütün filiallardakı xal QR-ları üzrə balansı */
export function pointsFor(phone: string, s: FlyerState) {
  const codes = s.referrals.filter((r) => r.phone === phone).map((r) => r.code);
  const scans = codes.reduce((n, c) => n + (s.refStats[c]?.ok ?? 0), 0);
  const earned = scans * s.settings.pointsPerScan;
  const converted = s.conversions.filter((c) => c.phone === phone).reduce((n, c) => n + c.points, 0);
  const balance = earned - converted;
  return { scans, earned, converted, balance, aznValue: balance / s.settings.pointsPerAzn };
}

/** Tam manatlara çevrilə bilən xalları Ozio balansına köçürür */
export async function convertPoints(phone: string): Promise<Conversion | null> {
  await wait(900);
  const { balance } = pointsFor(phone, getState());
  const per = getState().settings.pointsPerAzn;
  const azn = Math.floor(balance / per);
  if (azn < 1) return null;
  const c: Conversion = { phone, points: azn * per, azn, t: Date.now() };
  update((s) => ({ conversions: [...s.conversions, c] }));
  return c;
}

/* ---------- Gizli məhsul ---------- */

export const activeDrop = (branchId: string, s: FlyerState) => s.drops.find((d) => d.active && d.branchIds.includes(branchId));

export function dropStats(drop: HiddenDrop, branchId: string, s: FlyerState) {
  const claimed = s.claims.filter((c) => c.dropId === drop.id && c.branchId === branchId).length;
  return { claimed, limit: drop.limit, left: Math.max(0, drop.limit - claimed) };
}

export function myClaim(drop: HiddenDrop, branchId: string, s: FlyerState): Claim | undefined {
  const dev = deviceId();
  return s.claims.find((c) => c.dropId === drop.id && c.branchId === branchId && c.deviceId === dev);
}

export type ClaimResult = { status: 'ok' | 'mine'; claim: Claim } | { status: 'soldout' | 'inactive' };

export function claimDrop(branchId: string): ClaimResult {
  const s = getState();
  const drop = activeDrop(branchId, s);
  if (!drop) return { status: 'inactive' };
  const mine = myClaim(drop, branchId, s);
  if (mine) return { status: 'mine', claim: mine };
  if (dropStats(drop, branchId, s).left <= 0) return { status: 'soldout' };
  const claim: Claim = { code: `G-${Math.floor(1000 + Math.random() * 8999)}`, dropId: drop.id, branchId, deviceId: deviceId(), t: Date.now() };
  update((st) => ({ claims: [...st.claims, claim] }));
  return { status: 'ok', claim };
}

export const saveDrop = (d: HiddenDrop) =>
  update((s) => ({ drops: s.drops.some((x) => x.id === d.id) ? s.drops.map((x) => (x.id === d.id ? d : x)) : [d, ...s.drops] }));

export const deleteDrop = (id: string) => update((s) => ({ drops: s.drops.filter((d) => d.id !== id), claims: s.claims.filter((c) => c.dropId !== id) }));

/** Kassa hədiyyəni təhvil verdi – kod bir dəfə işləyir */
export const redeemClaim = (code: string) =>
  update((s) => ({ claims: s.claims.map((c) => (c.code === code && !c.redeemedAt ? { ...c, redeemedAt: Date.now() } : c)) }));

/* ---------- Rəy ---------- */

export const markFeedback = (id: string, seen: boolean) => update((s) => ({ feedback: s.feedback.map((f) => (f.id === id ? { ...f, seen } : f)) }));

export async function submitFeedback(data: Pick<Feedback, 'branchId' | 'rating' | 'note' | 'attachments'>): Promise<Feedback> {
  await wait(600);
  const fb: Feedback = { id: uid('fb-'), t: Date.now(), deviceId: deviceId(), seen: false, ...data };
  update((s) => ({ feedback: [fb, ...s.feedback] }));
  return fb;
}
