import { TEXT } from '@/data/text';

/** Həftənin sonu: bazar günü 23:59:59 */
export function weekEnd(now: Date = new Date()): Date {
  const d = new Date(now);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  d.setHours(23, 59, 59, 999);
  if (d <= now) d.setDate(d.getDate() + 7);
  return d;
}

export const formatDate = (d: Date): string => `${d.getDate()} ${TEXT.months[d.getMonth()]}`;

/** Həftənin başlanğıc və son günü: ["30 noyabr", "6 dekabr"] */
export function weekBounds(now: Date = new Date()): [string, string] {
  const end = weekEnd(now);
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  return [formatDate(start), formatDate(end)];
}

/** "30 noyabr – 6 dekabr" */
export const weekRange = (now?: Date): string => weekBounds(now).join(' – ');
