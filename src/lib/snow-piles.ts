/*
 * Kartların üstünə yığılan qar. Hər kartın öz kiçik canvas-ı var və o, ekrana yox, SƏHİFƏYƏ bağlanır:
 * sürüşdürəndə kartla birlikdə gedir (geri qalmır), başlıq, səbət zolağı və çat isə üstündən keçir (z-index).
 */

/** Üstünə qar yığılan səthlər */
const SURFACES = '.vacancy, .career__promise, .career__banner, .career__team, .pcard, .news__card, .camp, .svc__card, .crew__card, .shelf, .deck__card.is-front img, .comics__card';
const BIN = 4;
const MAX_H = 13;
/** Kartın eninin hər pikselinə saniyədə düşən (gözə görünməyən) xırda qar */
const DRIFT = 0.035;

/** seed – hər kartın öz təpə-çuxur forması olsun */
interface Pile {
  h: Float32Array;
  radius: number;
  seed: number;
  /** kartı yandan kəsən valideyn (karusel); null – yoxdur */
  clip: Element | null;
  canvas: HTMLCanvasElement;
  dirty: boolean;
  at: string;
}
interface Surface { pile: Pile; x: number; y: number; w: number }

/** Künc yumrudursa, üst kənar kənarlara doğru aşağı əyilir */
function drop(x: number, w: number, r: number) {
  const d = Math.min(x, w - x);
  return d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2));
}

/** 0..1 arası "təsadüfi", amma hər dəfə eyni: yenidən çəkəndə dənəciklər yerindən oynamasın */
const rand = (n: number) => {
  const v = Math.sin(n * 91.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Yumşaq təsadüfi xətt (0..1): sinusdan fərqli olaraq təkrarlanan naxış vermir */
function noise(x: number, seed: number) {
  const i = Math.floor(x), f = x - i;
  const a = rand(i + seed * 57), b = rand(i + 1 + seed * 57);
  return a + (b - a) * f * f * (3 - 2 * f);
}

/** Yığının bu nöqtədə ala biləcəyi hündürlük payı: yer-yer qalın topa, yer-yer nazik qat və ya boşluq */
function relief(x: number, seed: number) {
  const v = noise(x / 130, seed) * 0.6 + noise(x / 42, seed + 1) * 0.28 + noise(x / 13, seed + 2) * 0.12;
  return Math.min(1.25, Math.max(0, (v - 0.27) * 2.4));
}

/** Bir topa qar: ortası hündür, ətrafa yayılır; kənarlarda az qalır (yumru forma) */
function deposit({ pile, w }: Surface, x: number, amount: number, spread: number) {
  const { h, radius, seed } = pile;
  const from = Math.max(0, Math.floor((x - spread) / BIN)), to = Math.min(h.length - 1, Math.ceil((x + spread) / BIN));
  for (let i = from; i <= to; i++) {
    const bx = i * BIN + BIN / 2;
    const k = 1 - Math.abs(bx - x) / spread;
    if (k <= 0) continue;
    const edge = Math.min(1, Math.max(0, (Math.min(bx, w - bx) - radius * 0.12) / 22));
    const max = MAX_H * Math.sqrt(edge) * relief(bx, seed);
    // tavana yaxınlaşdıqca yavaşıyır
    h[i] = Math.min(max, h[i] + amount * k * Math.max(0.15, 1 - h[i] / (max || 1)));
  }
  // sivri uclar qalmasın
  for (let i = Math.max(1, from); i < Math.min(h.length - 1, to); i++) h[i] = h[i] * 0.7 + (h[i - 1] + h[i + 1]) * 0.15;
  pile.dirty = true;
}

function clipperOf(el: Element): Element | null {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (getComputedStyle(p).overflowX !== 'visible') return p;
  }
  return null;
}

/** layer – səhifənin yuxarı-sol küncündəki boş qat; canvas-lar onun içinə qoyulur */
export function createPiles(layer: HTMLElement) {
  const store = new WeakMap<Element, Pile>();
  const shown = new Map<Element, Pile>();
  let surfaces: Surface[] = [];
  let scanned = 0;

  const pileOf = (el: Element, width: number): Pile => {
    const bins = Math.ceil(width / BIN);
    let pile = store.get(el);
    if (!pile || pile.h.length !== bins) {
      pile?.canvas.remove();
      // künc faizlə verilibsə (banner şəkli), eninə görə hesablanır
      const corner = getComputedStyle(el).borderTopLeftRadius;
      const radius = (parseFloat(corner) || 0) * (corner.split(' ')[0].endsWith('%') ? width / 100 : 1);
      const canvas = document.createElement('canvas');
      pile = { h: new Float32Array(bins), radius, seed: Math.random() * 100, clip: clipperOf(el), canvas, dirty: true, at: '' };
      store.set(el, pile);
    }
    return pile;
  };

  const hide = (el: Element) => {
    shown.get(el)?.canvas.remove();
    shown.delete(el);
  };

  /** Ekranda və ona yaxın olan kartlar (bir ekran aşağı-yuxarı ehtiyatla, sürüşəndə hazır olsun) */
  const scan = () => {
    const found = new Set<Element>();
    const vh = window.innerHeight;
    for (const el of document.querySelectorAll(SURFACES)) {
      const r = el.getBoundingClientRect();
      if (r.width < 80 || r.bottom < -vh || r.top > vh * 2) continue;
      if (el.closest('.reveal:not(.is-visible)')) continue;
      found.add(el);
      if (!shown.has(el)) shown.set(el, pileOf(el, (el as HTMLElement).offsetWidth));
    }
    for (const el of shown.keys()) if (!found.has(el)) hide(el);
  };

  const paint = (pile: Pile, w: number) => {
    const { canvas, h, radius } = pile;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const height = MAX_H * 2 + radius * 0.6 + 16;
    const pw = Math.ceil(w * dpr), ph = Math.ceil(height * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
      canvas.style.width = `${pw / dpr}px`;
      canvas.style.height = `${ph / dpr}px`;
    }
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, height);
    const { seed } = pile;
    // üst xətt kənardan yuxarıda, alt xətt isə kartın ÜZƏRİNƏ aşır: qar əşyanın üstünə yatmış kimi
    const point = (i: number): Point => {
      const x = Math.min(w, i * BIN + BIN / 2);
      const edge = MAX_H + 2 + drop(x, w, radius);
      const snow = h[i] > 0.25 ? h[i] : 0;
      const wave = 0.15 + 0.75 * noise(x / 21, seed + 3);
      const drip = noise(x / 34, seed + 4) ** 6 * 1.1; // hərdən bir aşağı sallanan topa
      return { x, edge, top: edge - snow * (0.6 + 0.35 * noise(x / 10, seed + 5)), bottom: edge + snow * (wave + drip) };
    };
    // hər topa iki tərəfdən hündürlüyü sıfır olan nöqtə ilə bitir: uclar kartın kənarında itsin
    for (let i = 0; i < h.length; i++) {
      if (h[i] <= 0.25) continue;
      const points = [point(Math.max(0, i - 1))];
      while (i < h.length && h[i] > 0.25) points.push(point(i++));
      points.push(point(Math.min(h.length - 1, i)));
      shape(ctx, points);
    }
    // kartın üzünə qonub qalan tək-tək dənəciklər
    ctx.fillStyle = 'rgb(235 242 255 / .75)';
    for (let k = 0, x = 9; x < w - 9; k++, x += 11 + rand(seed + k) * 22) {
      const snow = h[Math.floor(x / BIN)] ?? 0;
      if (snow < 3) continue;
      ctx.beginPath();
      ctx.arc(x, MAX_H + 2 + drop(x, w, radius) + snow * 0.9 + 2 + rand(seed * 3 + k) * 11, 0.6 + rand(seed * 7 + k) * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    pile.dirty = false;
  };

  return {
    /** Kartların bu kadrdakı yeri oxunur, xırda qar əlavə olunur, dəyişən yığınlar yenidən çəkilir */
    update(now: number, dt: number) {
      if (now - scanned > 300) { scanned = now; scan(); }
      // əvvəl bütün ölçülər oxunur, sonra yazılır
      const origin = layer.getBoundingClientRect();
      const pageWidth = document.documentElement.clientWidth;
      // arxaya keçən banner kartı artıq uyğun gəlmir: qarı dərhal götürülür
      const read = [...shown].map(([el, pile]) => ({
        el, pile, r: el.isConnected && el.matches(SURFACES) ? el.getBoundingClientRect() : null,
        width: (el as HTMLElement).offsetWidth, box: pile.clip?.getBoundingClientRect()
      }));
      surfaces = [];
      for (const { el, pile, r, width, box } of read) {
        if (!r) { hide(el); continue; }
        // karuseldən yana çıxan kartın qarı görünməsin (səhifəni də enləndirməsin)
        const inside = r.left >= (box?.left ?? 0) - 2 && r.right <= Math.min(box?.right ?? pageWidth, pageWidth) + 2;
        if (!inside) { pile.canvas.remove(); continue; }
        if (!pile.canvas.isConnected) layer.append(pile.canvas);
        const s: Surface = { pile, x: r.left, y: r.top, w: width };
        surfaces.push(s);
        for (let n = width * DRIFT * dt; n > Math.random(); n--) deposit(s, Math.random() * width, 0.8, 6 + Math.random() * 16);
        const at = `translate(${(r.left - origin.left).toFixed(1)}px, ${(r.top - origin.top - MAX_H - 2).toFixed(1)}px) scale(${(r.width / width).toFixed(4)})`;
        if (at !== pile.at) pile.canvas.style.transform = pile.at = at;
        if (pile.dirty) paint(pile, width);
      }
    },

    /** Dənəcik kartın üstünə (yığılmış qarın səthinə) dəyibsə, orada qalır və true qaytarılır */
    land(x: number, fromY: number, toY: number, size: number): boolean {
      for (const s of surfaces) {
        const at = x - s.x;
        if (at < 0 || at > s.w) continue;
        const top = s.y + drop(at, s.w, s.pile.radius) - (s.pile.h[Math.floor(at / BIN)] ?? 0);
        if (fromY <= top && toY >= top) {
          deposit(s, at, size * 0.3, size * 2);
          return true;
        }
      }
      return false;
    },

    clear() {
      for (const el of shown.keys()) hide(el);
      surfaces = [];
    }
  };
}

interface Point { x: number; edge: number; top: number; bottom: number }

/** Nöqtələrdən yumşaq əyri keçirir (mövcud yolun davamı kimi) */
function trace(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0], last[1]);
}

/** Bir qar qatı: kənarın üstünü örtür, altı dalğalı şəkildə kartın üzərinə yatır, həcm üçün alt tərəfi kölgəlidir */
function shape(ctx: CanvasRenderingContext2D, pts: Point[]) {
  const top = pts.map((p): [number, number] => [p.x, p.top]);
  const bottom = pts.map((p): [number, number] => [p.x, p.bottom]).reverse();
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(top[0][0], top[0][1]);
    trace(ctx, top);
    trace(ctx, bottom);
    ctx.closePath();
  };

  // kartın üzərinə düşən kölgə
  ctx.save();
  ctx.shadowColor = 'rgb(0 0 0 / .5)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#f4f8ff';
  outline();
  ctx.fill();
  ctx.restore();

  // alt kənar boyu mavi çalar: qar yastı yox, qalın görünsün
  ctx.save();
  outline();
  ctx.clip();
  ctx.strokeStyle = 'rgb(150 175 215 / .28)';
  for (const width of [11, 7, 3.5]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(bottom[0][0], bottom[0][1]);
    trace(ctx, bottom);
    ctx.stroke();
  }
  ctx.restore();
}
