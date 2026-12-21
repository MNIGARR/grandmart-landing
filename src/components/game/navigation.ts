import { DOOR, DOOR_MID, INNER, LANE_OUT, SOLIDS } from './gfx/layout';
export type Point = { x: number; z: number };
export type Stop = 'bay' | 'roll' | 't1' | 't2' | 'k1' | 'k2' | 'k3' | 'info' | 'oven' | 'exit';
export type Destination = Point & { look: Point & { y: number } };
export const STOPS: Record<Stop, Destination> = {
  oven: { x: 9, z: -10, look: { x: 9, y: 1.62, z: -14.9 } },
  info: { x: 11.5, z: 13.25, look: { x: 14, y: 1.35, z: 13.1 } },
  bay: { x: 15.82, z: 14.8, look: { x: 15.82, y: 0.86, z: 16.3 } },
  roll: { x: -10.21, z: 8, look: { x: -11.04, y: 1.18, z: 8 } },
  t1: { x: -8.6, z: 11.75, look: { x: -8.6, y: 1.17, z: 12.9 } },
  t2: { x: -5.5, z: 11.75, look: { x: -5.5, y: 1.17, z: 12.9 } },
  k1: { x: -1.88, z: 12.3, look: { x: -0.5, y: 1.17, z: 13.1 } },
  k2: { x: 1.52, z: 12.3, look: { x: 2.9, y: 1.17, z: 13.1 } },
  k3: { x: 4.92, z: 10.5, look: { x: 6.15, y: 1.17, z: 13.1 } },
  exit: { x: LANE_OUT, z: INNER.z1 - 1.25, look: { x: LANE_OUT, y: 1.54, z: INNER.z1 + 6 } },
};
/** Only a deliberate step out of the exit lane starts the walk onto the pavement.
 * Keep the indoor planner bounded so routes cannot cut through the shop front. */
export function acrossThreshold(x: number, z: number, yaw: number, forward: number) {
  return z >= INNER.z1 - 0.36 && x > DOOR.x0 + 0.29 && x < DOOR_MID - 0.29 && forward > 0.25 && Math.cos(yaw) < -0.74;
}
export function nearby(x: number, z: number): Stop | null {
  if (x > 6 && x < 12 && z < -7.46) return 'oven';
  if (x > 12.24 && z > 14.14) return 'bay';
  if (x > 11.29 && x < 13.5 && z > 12.04 && z < 14.48) return 'info';
  if (x > 9 && x < 10.68 && z > 15.32) return 'exit';
  if (x > -11.28 && x < -9.65 && (Math.abs(z - 8) < 1.22 || Math.abs(z - 12.1) < 0.95)) return 'roll';
  if (z > 11.05 && z < 12.5) {
    if (Math.abs(x + 8.6) < 1.14) return 't1';
    if (Math.abs(x + 5.5) < 0.92) return 't2';
  }
  if (z > 10.13 && z < 14.84) {
    if (Math.abs(x + 1.85) < 0.74) return 'k1';
    if (Math.abs(x - 1.55) < 0.74) return 'k2';
    if (Math.abs(x - 4.95) < 0.75) return 'k3';
  }
  return null;
}
export function blocked(x: number, z: number, r = 0.28) {
  if (Math.abs(x) > 20 - r || Math.abs(z) > 17.5 - r) return true;
  for (const b of SOLIDS) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true;
  return false;
}
// 25 cm walkable grid, reused for each requested route.
export function planner() {
  const w = 161,
    h = 141,
    n = w * h;
  const solid = new Uint8Array(n),
    queue = new Int32Array(n),
    prev = new Int32Array(n);
  const point = (i: number) => ({ x: (i % w) / 4 - 20, z: Math.floor(i / w) / 4 - 17.5 });
  for (let i = 0; i < n; i++) {
    const { x, z } = point(i);
    solid[i] = Number(blocked(x, z, 0.36));
  }
  const at = (p: Point) => Math.round((p.z + 17.5) * 4) * w + Math.round((p.x + 20) * 4);
  const dirs = [-1, 1, w, -w, w + 1, w - 1, 1 - w, -w - 1];
  return function route(from: Point, to: Point) {
    const start = at(from),
      end = at(to);
    prev.fill(-1);
    prev[start] = start;
    queue[0] = start;
    let best = start,
      min = Infinity,
      tail = 1;
    for (let head = 0; head < tail; head++) {
      const i = queue[head],
        p = point(i),
        d = (p.x - to.x) ** 2 + (p.z - to.z) ** 2;
      if (d < min) {
        best = i;
        min = d;
      }
      if (i === end) break;
      for (const step of dirs) {
        const j = i + step;
        if (solid[j] || prev[j] !== -1) continue;
        if (Math.abs(step) > w / 2 && Math.abs(step) !== w) {
          const side = step - Math.sign(step) * w;
          if (solid[i + side] || solid[j - side]) continue;
        }
        prev[j] = i;
        queue[tail++] = j;
      }
    }
    if (min > 1.15) return [];
    const path: Point[] = [];
    let last = 0;
    for (let i = best; i !== start; i = prev[i]) {
      const delta = i - prev[i];
      if (delta !== last) path.push(point(i));
      last = delta;
    }
    return path.reverse();
  };
}

/** Test the frame and both wheel axles before steering around an obstruction. */
export function cartFits(x: number, z: number, yaw: number) {
  const sx = Math.sin(yaw),
    sz = Math.cos(yaw);
  for (let a = 0.52; a <= 1.43; a += 0.3) {
    const px = x - sx * a, pz = z - sz * a;
    // The front wheels cross the recessed door track before the player.
    if (pz > INNER.z1 - 0.34 && px > DOOR.x0 + 0.36 && px < DOOR_MID - 0.36) continue;
    if (blocked(px, pz, 0.332)) return false;
  }
  return true;
}

export function steerCart(at: Point, current: number, desired: number, dt: number) {
  const diff = Math.atan2(Math.sin(desired - current), Math.cos(desired - current));
  const wanted = current + Math.sign(diff) * Math.min(Math.abs(diff), dt * 3.2);
  if (cartFits(at.x, at.z, wanted)) return wanted;
  if (cartFits(at.x, at.z, current)) return current;
  // At tight corners keep the trolley alongside the player, not inside a shelf.
  for (let i = 1; i <= 32; i++) {
    const offset = ((diff < 0 ? -1 : 1) * i * Math.PI) / 32;
    if (cartFits(at.x, at.z, current + offset)) return current + offset;
    if (cartFits(at.x, at.z, current - offset)) return current - offset;
  }
  return null;
}
