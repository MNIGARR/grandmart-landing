/** Azərbaycan mobil operator kodları (nömrənin ilk iki rəqəmi, 0 və +994 olmadan) */
const MOBILE_CODES = ['10', '50', '51', '55', '60', '70', '77', '99'];

/** Yazılandan yalnız yerli 9 rəqəmi çıxarır: +994, 994 və ilk 0 atılır */
export function localDigits(raw: string): string {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('994')) d = d.slice(3);
  else if (d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 9);
}

/** 501234567 → "50 123 45 67" */
export function formatLocal(d: string): string {
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');
}

export const isMobile = (d: string): boolean => d.length === 9 && MOBILE_CODES.includes(d.slice(0, 2));

/**
 * Səbəti nömrəyə bağlı Ozio hesabına göndərir.
 * DİQQƏT: Ozio-nun açıq API-si bu layihəyə qoşulmayıb – bu, yer tutucudur və heç yerə sorğu göndərmir.
 * Real inteqrasiya hazır olanda yalnız bu funksiyanın içi dəyişir.
 */
export async function sendCartToOzio(phone: string, items: readonly string[]): Promise<void> {
  void phone; void items;
  await new Promise((resolve) => setTimeout(resolve, 700));
}
