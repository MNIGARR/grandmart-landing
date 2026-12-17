import { PICKUP } from '@/data/checkout';

const pad = (n: number) => String(n).padStart(2, '0');
export const hhmm = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

/** Seçilə bilən günlər: bu gündən başlayaraq PICKUP.days gün (0 = bu gün) */
export function pickupDays(now: Date): { offset: number; date: Date }[] {
  return Array.from({ length: PICKUP.days }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    return { offset, date };
  });
}

/** Gün üçün boş saatlar. Bu gün üçün hazırlıq vaxtından əvvəlkilər çıxarılır. */
export function pickupSlots(offset: number, now: Date): string[] {
  const earliest = offset === 0 ? now.getHours() * 60 + now.getMinutes() + PICKUP.leadMin : 0;
  const slots: string[] = [];
  for (let m = PICKUP.openMin; m <= PICKUP.lastMin; m += PICKUP.stepMin) {
    if (m >= earliest) slots.push(hhmm(m));
  }
  return slots;
}

/** "HH:MM" + gün ofseti → həmin an (yerli vaxt) */
export function pickupMoment(offset: number, time: string, now: Date): Date {
  const [h, m] = time.split(':').map(Number);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, h, m);
}

/* Tarix adları əl ilə verilir: brauzerin "az" dil məlumatı olmayanda tarix ingiliscə/qarışıq çıxırdı */
const WEEKDAYS = ['bazar', 'bazar ertəsi', 'çərşənbə axşamı', 'çərşənbə', 'cümə axşamı', 'cümə', 'şənbə'];
const WEEKDAYS_SHORT = ['Bazar', 'B. ertəsi', 'Ç. axşamı', 'Çərşənbə', 'C. axşamı', 'Cümə', 'Şənbə'];
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const MONTHS_SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'];

/** Günün görünən adı: Bu gün / Sabah / "Çərşənbə" + "18 dek" */
export function dayLabel(offset: number, date: Date, today: string, tomorrow: string): { top: string; sub: string } {
  const sub = `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
  if (offset === 0) return { top: today, sub };
  if (offset === 1) return { top: tomorrow, sub };
  return { top: WEEKDAYS_SHORT[date.getDay()], sub };
}

/** "cümə, 18 dekabr, 13:30" */
export const fullMoment = (d: Date): string => `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}, ${hhmm(d.getHours() * 60 + d.getMinutes())}`;

/* ---- kart yoxlamaları (yalnız forma səviyyəsində) ---- */

export const cardDigits = (raw: string): string => raw.replace(/\D/g, '').slice(0, 16);
export const formatCard = (d: string): string => d.replace(/(\d{4})(?=\d)/g, '$1 ');

/** Luhn alqoritmi */
export function luhn(d: string): boolean {
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return d.length === 16 && sum % 10 === 0;
}

/** "1229" → "12/29" */
export function formatExpiry(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export function validExpiry(v: string, now: Date): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  // kart ayın sonuna qədər etibarlıdır
  return new Date(year, month, 1) > now;
}

/**
 * Ödənişi həyata keçirir.
 * DİQQƏT: ödəniş şlüzu bu layihəyə qoşulmayıb – bu, yer tutucudur, kart məlumatları heç yerə göndərilmir.
 * Real inteqrasiya hazır olanda yalnız bu funksiyanın içi dəyişir (kart məlumatı brauzerdən deyil, şlüzun öz forması/tokeni ilə alınmalıdır).
 */
export async function payOrder(amount: number): Promise<void> {
  void amount;
  await new Promise((resolve) => setTimeout(resolve, 900));
}

/** "18.12.2026, 13:30" – qəbzdəki ödəniş vaxtı */
export const receiptDate = (d: Date): string => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${hhmm(d.getHours() * 60 + d.getMinutes())}`;
