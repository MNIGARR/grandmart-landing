/**
 * Vərəqin küncdən qatlanması (page curl) – saf həndəsə, DOM-a toxunmur.
 *
 * Vərəq düzbucaqlıdır (0..pw × 0..ph, yerli koordinat). Tutulan künc C (aşağı künc, cildin əks tərəfi) barmaqla P nöqtəsinə çəkilir.
 * Qatlanma xətti C ilə P-nin orta perpendikulyarıdır. Bu xəttin C tərəfindəki hissə qopub xəttə görə güzgülənir və "arxası görünən qanad"
 * (flap) olur, qalan hissə yerində qalır (base). Qanadın altında növbəti səhifə görünür.
 */
export type Pt = [number, number];

export interface Curl {
  /** yerində qalan hissə (clip-path üçün) */
  base: Pt[];
  /** qopan hissə – qanadın öz koordinatında (güzgülənməzdən əvvəl) */
  flap: Pt[];
  /** qanadın güzgülənməsi: CSS matrix(a, b, c, d, e, f) */
  m: [number, number, number, number, number, number];
  /** qatlanma xəttinə perpendikulyar istiqamət (vahid vektor, C tərəfə) */
  n: Pt;
  /** qatlanma xəttinin vərəqin mərkəzindən n boyunca yeri (px) */
  off: number;
}

const half = (poly: Pt[], g: (p: Pt) => number): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ga = g(a), gb = g(b);
    if (ga >= 0) out.push(a);
    if ((ga >= 0) !== (gb >= 0)) {
      const k = ga / (ga - gb);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  }
  return out;
};

/**
 * dir: 1 – sağ səhifə (cild solda), -1 – sol səhifə (cild sağda).
 * t: 0 düz … 1 tam çevrilib. dy: barmağın şaquli sapması (px, mənfi – yuxarı).
 */
export function curlAt(pw: number, ph: number, dir: 1 | -1, t: number, dy = 0): Curl | null {
  if (t <= 0.0005) return null;
  const k = Math.min(1, t);
  const cx = dir === 1 ? pw : 0, cy = ph;
  const ex = dir === 1 ? -pw : 2 * pw; // C-nin cildə görə güzgüsü: tam çevrilmiş vəziyyətdə P burada olur
  const lift = 0.2 * ph * Math.sin(Math.PI * k) ** 0.85; // künc yuxarı qalxır: qatlanma xətti əyilir
  const px = cx + (ex - cx) * k;
  const py = Math.min(ph * 1.06, Math.max(ph * 0.45, cy - lift + dy * Math.sin(Math.PI * k)));
  const vx = cx - px, vy = cy - py;
  const len = Math.hypot(vx, vy);
  if (len < 0.5) return null;
  const nx = vx / len, ny = vy / len;
  const mx = (cx + px) / 2, my = (cy + py) / 2;
  const rect: Pt[] = [[0, 0], [pw, 0], [pw, ph], [0, ph]];
  const d = (p: Pt) => (p[0] - mx) * nx + (p[1] - my) * ny;
  const mn = mx * nx + my * ny;
  return {
    base: half(rect, (p) => -d(p)),
    flap: half(rect, d),
    m: [1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * mn * nx, 2 * mn * ny],
    n: [nx, ny],
    off: (mx - pw / 2) * nx + (my - ph / 2) * ny
  };
}

export const poly = (pts: Pt[]) => (pts.length < 3 ? 'polygon(0 0, 0 0, 0 0)' : `polygon(${pts.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`);

/** CSS linear-gradient: bucaq n istiqamətinə uyğun, mövqelər px ilə qatlanma xəttindən (s0) hesablanır */
export function gradient(c: Curl, pw: number, ph: number, stops: (s0: number) => string): string {
  const [nx, ny] = c.n;
  const deg = (Math.atan2(nx, -ny) * 180) / Math.PI;
  const lg = Math.abs(pw * nx) + Math.abs(ph * ny); // qradiyent xəttinin uzunluğu
  const s0 = c.off + lg / 2;
  return `linear-gradient(${deg.toFixed(2)}deg, ${stops(s0)})`;
}
