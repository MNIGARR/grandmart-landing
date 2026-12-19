/**
 * Alıcıların marşrutu: mağaza döşəməsi 25 sm-lik şəbəkəyə bölünür, toqquşma sahələri (`SOLIDS`) bağlanır,
 * yol A* ilə tapılır və açıq sahədə düzləndirilir.
 */
import { INNER, SOLIDS } from './layout';

export interface Point { x: number; z: number }
export interface Disc extends Point { r: number }

const CELL = 0.25;
const COLS = Math.round((INNER.x1 - INNER.x0) / CELL), ROWS = Math.round((INNER.z1 - INNER.z0) / CELL);
/** kassa, giriş və xidmət zonası oyunçu üçün boş qalır: alıcılar ora girmir */
const FRONT = { x0: -1.6, z0: 10.4 };

const cx = (n: number) => INNER.x0 + (n % COLS + 0.5) * CELL;
const cz = (n: number) => INNER.z0 + (Math.floor(n / COLS) + 0.5) * CELL;

export interface Nav {
  free: (x: number, z: number) => boolean;
  /** `r` radiuslu dairə divara və rəfə dəymirmi (şəbəkəsiz, dəqiq) */
  clear: (x: number, z: number, r: number) => boolean;
  /** başlanğıcdan hədəfə nöqtələr; yol yoxdursa `null` */
  path: (from: Point, to: Point, avoid?: readonly Disc[]) => Point[] | null;
}

/** Kiçik ikilik yığın: ən ucuz xana birinci çıxır */
class Heap {
  private list: [number, number][] = [];
  get size() { return this.list.length; }
  push(cost: number, n: number) {
    const h = this.list;
    let i = h.push([cost, n]) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (h[p][0] <= h[i][0]) break;
      [h[p], h[i]] = [h[i], h[p]];
      i = p;
    }
  }
  pop() {
    const h = this.list, top = h[0], last = h.pop()!;
    if (h.length) {
      h[0] = last;
      for (let i = 0; ;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < h.length && h[l][0] < h[m][0]) m = l;
        if (r < h.length && h[r][0] < h[m][0]) m = r;
        if (m === i) break;
        [h[m], h[i]] = [h[i], h[m]];
        i = m;
      }
    }
    return top[1];
  }
}

/** `radius` – hərəkət edən cismin yarımeni */
export function createNav(radius: number): Nav {
  const inside = (x: number, z: number, r: number) =>
    x < INNER.x0 + r || x > INNER.x1 - r || z < INNER.z0 + r || z > INNER.z1 - r
    || (x > FRONT.x0 - r && z > FRONT.z0 - r)
    || SOLIDS.some((b) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
  // 0 – bağlı, 1 – açıq, 2 – rəfə yaxın (keçmək olar, amma yol keçidin ortasına üstünlük verir)
  const grid = new Uint8Array(COLS * ROWS);
  for (let n = 0; n < grid.length; n++) grid[n] = inside(cx(n), cz(n), radius) ? 0 : inside(cx(n), cz(n), radius + 0.3) ? 2 : 1;

  const cell = (x: number, z: number) => {
    const i = Math.floor((x - INNER.x0) / CELL), j = Math.floor((z - INNER.z0) / CELL);
    return i < 0 || j < 0 || i >= COLS || j >= ROWS ? -1 : j * COLS + i;
  };
  /** nöqtə bağlı xanadadırsa, ən yaxın açıq xana */
  const snap = (p: Point) => {
    const c = cell(p.x, p.z);
    if (c >= 0 && grid[c]) return c;
    let best = -1, bd = 1.5;
    for (let n = 0; n < grid.length; n++) {
      if (!grid[n]) continue;
      const d = Math.hypot(cx(n) - p.x, cz(n) - p.z);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  };

  return {
    free: (x, z) => { const c = cell(x, z); return c >= 0 && grid[c] > 0; },
    clear: (x, z, r) => !inside(x, z, r),
    path(from, to, avoid = []) {
      const start = snap(from), goal = snap(to);
      if (start < 0 || goal < 0) return null;
      // insanların tutduğu xanalar bir dəfə işarələnir, axtarış hər xanada onları yenidən ölçmür
      const open = avoid.length ? grid.slice() : grid;
      for (const d of avoid) {
        const r = d.r + radius, i0 = Math.max(0, Math.floor((d.x - r - INNER.x0) / CELL)), i1 = Math.min(COLS - 1, Math.floor((d.x + r - INNER.x0) / CELL));
        const j0 = Math.max(0, Math.floor((d.z - r - INNER.z0) / CELL)), j1 = Math.min(ROWS - 1, Math.floor((d.z + r - INNER.z0) / CELL));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const n = j * COLS + i;
          if (n !== start && Math.hypot(cx(n) - d.x, cz(n) - d.z) < r) open[n] = 0;
        }
      }
      const shut = (n: number) => !open[n];
      if (shut(goal)) return null;
      const gi = goal % COLS, gj = Math.floor(goal / COLS);
      const cost = new Float32Array(grid.length).fill(Infinity);
      const prev = new Int32Array(grid.length).fill(-1);
      const done = new Uint8Array(grid.length);
      const heap = new Heap();
      cost[start] = 0;
      heap.push(0, start);
      while (heap.size && !done[goal]) {
        const n = heap.pop();
        if (done[n]) continue;
        done[n] = 1;
        const i = n % COLS, j = Math.floor(n / COLS);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ni = i + di, nj = j + dj, m = nj * COLS + ni;
          if ((!di && !dj) || ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
          // küncdən çəpinə kəsilmir
          if (done[m] || shut(m) || (di && dj && (shut(j * COLS + ni) || shut(nj * COLS + i)))) continue;
          const c = cost[n] + Math.hypot(di, dj) * (grid[m] === 2 ? 2.2 : 1);
          if (c >= cost[m]) continue;
          cost[m] = c;
          prev[m] = n;
          heap.push(c + Math.hypot(ni - gi, nj - gj), m);
        }
      }
      if (!done[goal]) return null;
      const pts: Point[] = [];
      for (let n = goal; n >= 0; n = prev[n]) pts.push({ x: cx(n), z: cz(n) });
      pts.reverse();
      // düzləndirmə: aralıq nöqtələr yalnız xətt tam açıq xanalardan keçəndə atılır
      const straight = (a: Point, b: Point) => {
        const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (CELL / 2));
        for (let s = 0; s <= steps; s++) {
          const c = cell(a.x + (b.x - a.x) * s / steps, a.z + (b.z - a.z) * s / steps);
          if (c < 0 || open[c] !== 1) return false;
        }
        return true;
      };
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1;) {
        let n = i + 1;
        while (n < pts.length - 1 && straight(pts[i], pts[n + 1])) n++;
        out.push(pts[n]);
        i = n;
      }
      return out;
    }
  };
}
