/**
 * Qız maskotun girişi (oğlanınkı kimi): oğlanın videosunda yığın yuvarlanıb dağılır (oğlan kəsilib çıxarılır),
 * qız yığının arasından qalxır, poza verir və küncə uçur. Kadrlar: public/brand/marti-qiz/intro.webp (videonun 18-ci kadrından).
 */
const CELL = { size: 520, cols: 8, first: 18, last: 96 };
const VIDEO = 640;                       // mənbə videonun ölçüsü
const SCALE = 0.73;                      // video pikseli → səhnə pikseli (boy oğlanınkı ilə eyni olur)
const CENTER = { x: 660, y: 228 };       // video kadrının səhnədəki mərkəzi
const SPRITE_SCALE = 0.6;                // künc maskotunun dəstindəki miqyas
const AIR = { cx: 360, cy: 326 };        // uçuş kadrında fiqurun mərkəzi (video pikseli)
export const GIRL_LIFT_MS = 2500;        // bu andan küncə uçur

export const GIRL_SHEET = '/brand/marti-qiz/intro.webp';
export const GIRL_CANVAS = { w: CELL.size, h: CELL.size };

/** Qızın vaxtı (ms) əsas videonun vaxtından: yığın dağılmağa başlayanda o da qalxır */
export const girlTime = (videoTime: number) => (videoTime - 1.33) * 1000;

/**
 * Əsas videoda oğlanın tutduğu sahə: [videonun kadrı (24 fps), sol, sağ, aşağı kənar] – video pikseli.
 * Aşağı kənar oğlanın yığından görünən yeridir; ondan aşağıdakı məhsullar olduğu kimi qalır.
 */
const BOY: [number, number, number, number][] = [
  [33, 610, 670, 165], [36, 590, 695, 232], [40, 500, 750, 268], [44, 460, 805, 292], [48, 505, 800, 325],
  [52, 500, 845, 350], [56, 530, 885, 362], [60, 530, 900, 372], [68, 450, 890, 388], [76, 540, 860, 400],
  [84, 540, 870, 418], [96, 540, 900, 418], [132, 480, 900, 430]
];

export function boyHole(videoTime: number): [number, number, number] {
  const f = videoTime * 24;
  if (f < BOY[0][0]) return [0, 0, 0];
  const i = BOY.findIndex(([k]) => k > f);
  if (i < 0) return [BOY[BOY.length - 1][1], BOY[BOY.length - 1][2], BOY[BOY.length - 1][3]];
  const a = BOY[i - 1], b = BOY[i], t = (f - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t];
}

/** videonun kadr nömrəsi: qalxma və poza bir dəfə, uçuşda sonuncu kadrlar gedib-qayıdır */
function frameAt(ms: number) {
  const n = CELL.first + Math.floor((ms * 24) / 1000);
  if (n <= CELL.last) return n;
  const span = 12, k = (n - CELL.last) % (span * 2);
  return CELL.last - (k <= span ? k : span * 2 - k);
}

interface Args {
  ms: number;                            // yığın tamamlanandan keçən vaxt
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  sheet: HTMLImageElement;
  box: { left: number; top: number; k: number };
  flightMs: number;
}

/** Bir kadr çəkir; uçuş bitəndə true qaytarır */
export function drawGirl({ ms, root, canvas, sheet, box, flightMs }: Args): boolean {
  const ctx = canvas.getContext('2d');
  if (!ctx) return true;
  const base = root.getBoundingClientRect();
  const from = {
    x: base.left + box.left + CENTER.x * box.k,
    y: base.top + box.top + CENTER.y * box.k,
    w: VIDEO * SCALE * box.k
  };
  let { x, y, w } = from;
  const u = Math.min(1, Math.max(0, (ms - GIRL_LIFT_MS) / flightMs));
  const target = u > 0 ? document.querySelector('.marti__canvas')?.getBoundingClientRect() : undefined;
  if (target) {
    // sonda fiqurun ölçüsü və yeri künc maskotu ilə üst-üstə düşür
    const unit = (target.width / 320) * SPRITE_SCALE;
    const to = {
      x: target.left + target.width / 2 - (AIR.cx - VIDEO / 2) * unit,
      y: target.top + target.height / 2 - (AIR.cy - VIDEO / 2) * unit
    };
    const e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
    w = from.w + (VIDEO * unit - from.w) * e;
    const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 40 };
    x = (1 - e) ** 2 * from.x + 2 * (1 - e) * e * mid.x + e ** 2 * to.x;
    y = (1 - e) ** 2 * from.y + 2 * (1 - e) * e * mid.y + e ** 2 * to.y;
  }
  Object.assign(canvas.style, {
    display: 'block', width: `${w}px`,
    transform: `translate3d(${x - w / 2}px, ${y - w / 2}px, 0)`
  });
  const i = frameAt(ms) - CELL.first;
  const { size, cols } = CELL;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(sheet, (i % cols) * size, Math.floor(i / cols) * size, size, size, 0, 0, size, size);
  return u === 1;
}
