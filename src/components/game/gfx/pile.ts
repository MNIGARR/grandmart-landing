import { rng } from './kit';
import type { Spec } from './products';

export type RestingPiece = {
  x: number;
  z: number;
  y: number;
  yaw: number;
  tilt: number;
  roll: number;
  size: number;
  shade: number;
};

// Produce that lies on its side and piles lengthwise.
export const LONG = new Set(['cucumber', 'zucchini', 'greens', 'pepper-carliston', 'potato-red']);

// Broccoli lies on its side, so a height field leaves it hanging in the air. Each head is
// approximated by balls along its stalk (see buildBroccoli): [height above the base, radius].
const BROCCOLI_BALLS = [
  [0.112, 0.06], // crown
  [0.06, 0.024], // neck
  [0.024, 0.024], // cut end of the stalk
] as const;

// Lower every head until it touches the sloped tray floor or a head already there.
function heap(spec: Spec, W: number, D: number, total: number, random: () => number) {
  const placed: { x: number; y: number; z: number; r: number }[] = [];
  const pieces: RestingPiece[] = [];
  const floor = (z: number) => -0.11 * z;
  // Keep every ball between the tray walls.
  const within = (size: number, offsets: number[], radii: number[]) => {
    const min = Math.max(...radii.map((r, i) => r - size / 2 - offsets[i]));
    const max = Math.min(...radii.map((r, i) => size / 2 - r - offsets[i]));
    return min < max ? min + random() * (max - min) : (min + max) / 2;
  };
  for (let n = 0; n < total; n++) {
    const size = 0.86 + random() * 0.235;
    const radii = BROCCOLI_BALLS.map(([, r]) => r * size);
    let best = Infinity;
    let chosen: RestingPiece | undefined;
    let balls: typeof placed = [];
    for (let trial = 0; trial < 60; trial++) {
      const yaw = random() * Math.PI * 2,
        roll = (random() - 0.5) * 0.9;
      // Most lie on their sides with the stalk end touching down; a few stay upright.
      const tilt = random() < 0.2 ? (random() - 0.5) * 0.7 : (random() < 0.5 ? -1 : 1) * (1 + random() * 0.3);
      // Stalk direction for the same Euler(roll, yaw, tilt, 'YXZ') that the shelf applies.
      const side = -Math.sin(tilt),
        fwd = Math.cos(tilt) * Math.sin(roll);
      const ux = side * Math.cos(yaw) + fwd * Math.sin(yaw),
        uy = Math.cos(tilt) * Math.cos(roll),
        uz = -side * Math.sin(yaw) + fwd * Math.cos(yaw);
      // Offsets from the middle of the head, which is what it rotates around.
      const along = BROCCOLI_BALLS.map(([s]) => (s - spec.h / 2) * size);
      const x = within(W, along.map((a) => a * ux), radii),
        z = within(D, along.map((a) => a * uz), radii);
      // Height the middle needs for each ball to rest on something.
      const needs = along.map((a, i) => {
        const bx = x + a * ux,
          bz = z + a * uz;
        let need = floor(bz) + radii[i] - a * uy;
        for (const other of placed) {
          const reach = (radii[i] + other.r) * 0.9; // florets interlock a little
          const flat = (bx - other.x) ** 2 + (bz - other.z) ** 2;
          if (flat < reach * reach) need = Math.max(need, other.y + Math.sqrt(reach * reach - flat) - a * uy);
        }
        return need;
      });
      const mid = Math.max(...needs);
      // Prefer low spots where both the crown and the stalk end are supported.
      const overhang = mid - Math.min(needs[0], needs[2]);
      const score = mid - floor(z) + overhang * 0.5 + (Math.abs(x) / W) * spec.h * 0.25 + (Math.abs(z) / D) * spec.h * 0.12 + random() * 0.008;
      if (score < best) {
        best = score;
        chosen = { x, z, y: mid - floor(z) - (spec.h * size) / 2, yaw, tilt, roll, size, shade: 0 };
        balls = along.map((a, i) => ({ x: x + a * ux, y: mid + a * uy, z: z + a * uz, r: radii[i] }));
      }
    }
    placed.push(...balls);
    pieces.push({ ...chosen!, shade: 0.78 + random() * 0.34 });
  }
  return pieces;
}

// Prefer a top piece near the front for the guided walk.
function frontFirst(pieces: RestingPiece[]) {
  const nearest = pieces.reduce((best, p) =>
    p.y + 0.24 * p.z - 0.13 * Math.abs(p.x) > best.y + 0.24 * best.z - 0.13 * Math.abs(best.x) ? p : best,
  );
  const i = pieces.indexOf(nearest);
  pieces[i] = pieces[0];
  pieces[0] = nearest;
  return pieces;
}

// Settle each fruit onto a small height field once, while the fixture is built.
// Sample along the length of a cucumber, so two crossing ones rest at different heights.
export function pile(id: string, spec: Spec, width: number, depth: number, minimum: number, seed: number) {
  const random = rng(seed >>> 0),
    long = LONG.has(id);
  const W = width - 0.056,
    D = depth - 0.064,
    grid = 0.02;
  const cols = Math.ceil(W / grid) + 3,
    rows = Math.ceil(D / grid) + 3;
  const elevation = new Float32Array(cols * rows);
  // Thin peppers need many more pieces before they read as a heap.
  const total = long ? Math.round(minimum * (id === 'pepper-carliston' ? 5.5 : 3.25)) : Math.ceil(minimum * (id === 'pear' ? 1.86 : id === 'potato' ? 4.2 : 2.18));
  // Potatoes lie flat and settle into the gaps between their neighbours.
  const potato = id === 'potato';
  if (id === 'broccoli') return frontFirst(heap(spec, W, D, total, random));
  const pieces: RestingPiece[] = [];
  const samples = long ? 9 : 1;
  for (let n = 0; n < total; n++) {
    const size = (long ? 0.79 : 0.86) + random() * (long ? 0.265 : 0.235);
    const radius = (id === 'cucumber' ? 0.024 : long ? spec.h * 0.55 : spec.w * 0.475) * size;
    const halfLength = long ? spec.w * 0.5 * size - radius : 0;
    const h = spec.h * size * (id === 'pear' ? 0.76 : 1);
    let best = Infinity,
      x = 0,
      z = 0,
      yaw = 0,
      y = 0,
      tilt = 0;
    for (let trial = 0; trial < (n === 0 ? 1 : 13); trial++) {
      const angle = (random() - 0.5) * Math.PI + (n % 2) * Math.PI;
      const dx = halfLength * Math.cos(angle),
        dz = -halfLength * Math.sin(angle);
      const limX = Math.max(0, W / 2 - radius - Math.abs(dx)),
        limZ = Math.max(0, D / 2 - radius - Math.abs(dz));
      const px = n === 0 ? -limX * 0.64 : (2 * random() - 1) * limX;
      const pz = n === 0 ? limZ * 0.76 : (2 * random() - 1) * limZ;
      const supports: number[] = [];
      for (let j = 0; j < samples; j++) {
        const u = long ? j / 4 - 1 : 0;
        const i = Math.round((px + dx * u + W / 2) / grid) + 1;
        const k = Math.round((pz + dz * u + D / 2) / grid) + 1;
        supports.push(elevation[k * cols + i]);
      }
      let peak = supports[0],
        slope = 0;
      if (long) {
        // Let the piece tip over like a rod: try slopes and keep the lowest middle that still
        // clears every support. It then rests on two contacts instead of hanging from the highest.
        peak = Infinity;
        for (let c = -12; c <= 12; c++) {
          const t = (c / 12) * 0.45;
          let need = 0;
          for (let j = 0; j < samples; j++) need = Math.max(need, supports[j] - (j / 4 - 1) * t * halfLength);
          if (need < peak - 1e-6 || (Math.abs(need - peak) < 1e-6 && Math.abs(t) < Math.abs(slope))) {
            peak = need;
            slope = t;
          }
        }
      }
      const score = peak + (Math.abs(px) / W) * h * 0.71 + (Math.abs(pz) / D) * h * 0.38 + random() * h * 0.12;
      if (score < best) {
        best = score;
        x = px;
        z = pz;
        y = peak;
        yaw = angle;
        tilt = slope;
      }
    }
    const dx = halfLength * Math.cos(yaw),
      dz = -halfLength * Math.sin(yaw);
    const spread = radius * (long ? 1.86 : 1.89);
    const r = Math.ceil(spread / grid);
    for (let j = 0; j < samples; j++) {
      const u = long ? j / 4 - 1 : 0;
      const px = x + u * dx + W / 2,
        pz = z + u * dz + D / 2;
      const cx = Math.round(px / grid) + 1,
        cz = Math.round(pz / grid) + 1;
      for (let a = Math.max(0, cx - r); a <= Math.min(cols - 1, cx + r); a++) {
        for (let b = Math.max(0, cz - r); b <= Math.min(rows - 1, cz + r); b++) {
          const v = (((a - 1) * grid - px) ** 2 + ((b - 1) * grid - pz) ** 2) / (spread * spread);
          if (v >= 1) continue;
          const offset = b * cols + a;
          elevation[offset] = Math.max(elevation[offset], y + h * Math.sqrt(1 - v) * (potato ? 0.8 : 0.96) + u * tilt * halfLength);
        }
      }
    }
    pieces.push({
      x,
      z,
      y,
      yaw,
      tilt: long ? tilt : (random() - 0.5) * (id === 'pear' ? 2.46 : potato ? 0.45 : 1.35),
      roll: (random() - 0.5) * (long ? 0.96 : potato ? 0.4 : 1.27),
      size,
      shade: 0.78 + random() * 0.34,
    });
  }
  return frontFirst(pieces);
}

// Product origins are at their base. Keep the same pose as a bag moves between
// the shopper, trolley, scale and conveyor, without running a physics solver.
export function inBag(id: string, key: number, slot: number) {
  const random = rng(key * 7919 + slot * 31);
  const jitter = (span: number) => (random() - 0.5) * span;
  const flip = slot % 2 ? Math.PI : 0;
  if (LONG.has(id)) {
    // Lay a pair alongside each other, bridge them with the third, then
    // reverse the direction of the next layer.
    const layer = Math.floor(slot / 3),
      place = slot % 3;
    const dir = layer % 2 ? -1 : 1;
    const bridge = place === 2;
    return {
      x: [0.014, -0.013, 0][place] * dir + jitter(0.009),
      y: 0.004 + layer * 0.064 + (bridge ? 0.032 : 0),
      z: [-0.03, 0.03, 0][place] + jitter(0.005),
      yaw: flip + dir * (bridge ? -0.55 : 0.16) + jitter(0.11),
      tilt: (bridge ? 0.083 : 0.016) * dir + jitter(0.024),
      roll: jitter(0.7),
    };
  }
  const layer = Math.floor(slot / 4);
  const angle = ((slot % 4) * Math.PI) / 2 + Math.PI / 4 + layer * 0.48;
  return {
    x: 0.082 * Math.cos(angle) + jitter(0.01),
    y: 0.006 + layer * 0.079,
    z: 0.058 * Math.sin(angle) + jitter(0.01),
    yaw: random() * Math.PI * 2,
    tilt: jitter(0.45),
    roll: jitter(0.38),
  };
}
