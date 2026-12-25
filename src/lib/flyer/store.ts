'use client';

import { useSyncExternalStore } from 'react';
import { FLYER_SETTINGS, HIDDEN_DROP } from '@/data/flyer';
import { createPersistedStore } from '@/lib/persisted-store';
import { readStorage, writeStorage } from '@/lib/storage';
import { seeded, uid } from './format';

/*
 * Rəqəmsal jurnalın brauzerdə saxlanan vəziyyəti: səbətlər, xal QR-ları (referal), gizli məhsul hədiyyələri, rəylər.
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

const EMPTY: FlyerState = { carts: {}, events: [], referrals: [], myRefs: {}, refSeen: [], refStats: {}, claims: [], feedback: [], conversions: [] };
const MAX_EVENTS = 300;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function sanitize(raw: unknown): FlyerState {
  if (!isObj(raw)) return EMPTY;
  const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
  const rec = <T,>(v: unknown) => (isObj(v) ? (v as Record<string, T>) : {});
  return {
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
const FIRST = ['Babək'];
const LAST = ['Əliyev', 'Məmmədov', 'Quliyev', 'Rzayev', 'Hüseynov', 'İsmayılov', 'Kərimov', 'Həsənov', 'Nəsirov', 'Abbasov'];

/** Nömrədən sabit demo ad */
function demoName(phone: string): string {
  let h = 0;
  for (const c of phone) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `${FIRST[h % FIRST.length]} ${LAST[(h >>> 5) % LAST.length]}`;
}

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

function refCode(rand: () => number): string {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = 'OZ';
  for (let i = 0; i < 6; i++) c += abc[Math.floor(rand() * abc.length)];
  return c;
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

/** Dostun xal linki (?ref=KOD) ilə açılış: unikal cihazdan ilk skan sayılır, öz kodun və təkrar skan sayılmır */
export function scanReferral(code: string, branchId: string, campaignId: string, device?: string): ScanResult {
  const dev = device ?? deviceId();
  const s0 = getState();
  const owner = s0.referrals.find((r) => r.code === code);
  const key = `${dev}|${code}`;
  const result: ScanResult = owner && owner.deviceId === dev ? 'self' : s0.refSeen.includes(key) ? 'duplicate' : 'ok';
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
  return { ...st, points: st.ok * FLYER_SETTINGS.pointsPerScan };
}

/** Nömrənin bütün filiallardakı xal QR-ları üzrə balansı */
export function pointsFor(phone: string, s: FlyerState) {
  const codes = s.referrals.filter((r) => r.phone === phone).map((r) => r.code);
  const scans = codes.reduce((n, c) => n + (s.refStats[c]?.ok ?? 0), 0);
  const earned = scans * FLYER_SETTINGS.pointsPerScan;
  const converted = s.conversions.filter((c) => c.phone === phone).reduce((n, c) => n + c.points, 0);
  const balance = earned - converted;
  return { scans, earned, converted, balance, aznValue: balance / FLYER_SETTINGS.pointsPerAzn };
}

/** Tam manatlara çevrilə bilən xalları Ozio balansına köçürür */
export async function convertPoints(phone: string): Promise<Conversion | null> {
  await wait(900);
  const { balance } = pointsFor(phone, getState());
  const per = FLYER_SETTINGS.pointsPerAzn;
  const azn = Math.floor(balance / per);
  if (azn < 1) return null;
  const c: Conversion = { phone, points: azn * per, azn, t: Date.now() };
  update((s) => ({ conversions: [...s.conversions, c] }));
  return c;
}

/* ---------- Gizli məhsul ---------- */

/** Digər müştərilərin artıq tapdığı hədiyyələr (demo: filiala görə sabit say) */
const FOUND_BY_OTHERS: Record<string, number> = (() => {
  const rand = seeded(2026);
  const out: Record<string, number> = {};
  for (const id of HIDDEN_DROP.branchIds) {
    const n = Math.floor(rand() * 5);
    for (let i = 0; i < n; i++) { rand(); rand(); rand(); if (rand() < 0.7) rand(); }
    out[id] = n;
  }
  return out;
})();

export const activeDrop = (branchId: string) => (HIDDEN_DROP.branchIds.includes(branchId) ? HIDDEN_DROP : undefined);

export function dropStats(branchId: string, s: FlyerState) {
  const claimed = (FOUND_BY_OTHERS[branchId] ?? 0) + s.claims.filter((c) => c.dropId === HIDDEN_DROP.id && c.branchId === branchId).length;
  return { claimed, limit: HIDDEN_DROP.limit, left: Math.max(0, HIDDEN_DROP.limit - claimed) };
}

export function myClaim(branchId: string, s: FlyerState): Claim | undefined {
  const dev = deviceId();
  return s.claims.find((c) => c.dropId === HIDDEN_DROP.id && c.branchId === branchId && c.deviceId === dev);
}

export type ClaimResult = { status: 'ok' | 'mine'; claim: Claim } | { status: 'soldout' | 'inactive' };

export function claimDrop(branchId: string): ClaimResult {
  if (!activeDrop(branchId)) return { status: 'inactive' };
  const s = getState();
  const mine = myClaim(branchId, s);
  if (mine) return { status: 'mine', claim: mine };
  if (dropStats(branchId, s).left <= 0) return { status: 'soldout' };
  const claim: Claim = { code: `G-${Math.floor(1000 + Math.random() * 8999)}`, dropId: HIDDEN_DROP.id, branchId, deviceId: deviceId(), t: Date.now() };
  update((st) => ({ claims: [...st.claims, claim] }));
  return { status: 'ok', claim };
}

/* ---------- Rəy ---------- */

export async function submitFeedback(data: Pick<Feedback, 'branchId' | 'rating' | 'note' | 'attachments'>): Promise<Feedback> {
  await wait(600);
  const fb: Feedback = { id: uid('fb-'), t: Date.now(), deviceId: deviceId(), seen: false, ...data };
  update((s) => ({ feedback: [fb, ...s.feedback] }));
  return fb;
}
