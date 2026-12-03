/**
 * Sürüşdürmə bitəndə brauzer eyni elementə "click" də göndərir – bu, məhsul modalını təsadüfən açmamalıdır.
 * Sürüşdürmə bitəndə bayraq qaldırılır, ilk klik onu "istehlak edir"; klik gəlməsə, qısa vaxtdan sonra özü sönür.
 */
let suppressNextClick = false;
let timer: number | undefined;

export function markDragEnd(): void {
  suppressNextClick = true;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => { suppressNextClick = false; }, 600);
}

/** Klik sürüşdürmənin davamıdırsa true qaytarır (və bayrağı sıfırlayır) */
export function consumeDragClick(): boolean {
  if (!suppressNextClick) return false;
  suppressNextClick = false;
  window.clearTimeout(timer);
  return true;
}
