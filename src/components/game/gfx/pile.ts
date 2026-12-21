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

// Settle each fruit onto a small height field once, while the fixture is built.
// Sample along the length of a cucumber, so two crossing ones rest at different heights.
export function pile(id: string, spec: Spec, width: number, depth: number, minimum: number, seed: number) {
  const random = rng(seed >>> 0),
    long = id === 'cucumber';
  const W = width - 0.056,
    D = depth - 0.064,
    grid = 0.02;
  const cols = Math.ceil(W / grid) + 3,
    rows = Math.ceil(D / grid) + 3;
  const elevation = new Float32Array(cols * rows);
  const total = long ? Math.round(minimum * 3.25) : Math.ceil(minimum * (id === 'pear' ? 1.86 : 2.18));
  const pieces: RestingPiece[] = [];
  const samples = long ? 9 : 1;
  for (let n = 0; n < total; n++) {
    const size = (long ? 0.79 : 0.86) + random() * (long ? 0.265 : 0.235);
    const radius = (long ? 0.024 : spec.w * 0.475) * size;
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
      let peak = 0,
        base = 0,
        end = 0;
      for (let j = 0; j < samples; j++) {
        const u = long ? j / 4 - 1 : 0;
        const i = Math.round((px + dx * u + W / 2) / grid) + 1;
        const k = Math.round((pz + dz * u + D / 2) / grid) + 1;
        const support = elevation[k * cols + i];
        peak = Math.max(peak, support);
        if (j === 0) base = support;
        end = support;
      }
      const slope = long ? Math.max(-0.19, Math.min(0.19, (end - base) / (2 * halfLength))) : 0;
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
          elevation[offset] = Math.max(elevation[offset], y + h * Math.sqrt(1 - v) * 0.96 + u * tilt * halfLength);
        }
      }
    }
    pieces.push({
      x,
      z,
      y,
      yaw,
      tilt: long ? tilt : (random() - 0.5) * (id === 'pear' ? 2.46 : 1.35),
      roll: (random() - 0.5) * (long ? 0.96 : 1.27),
      size,
      shade: 0.78 + random() * 0.34,
    });
  }
  // Prefer a top piece near the front for the guided walk.
  const nearest = pieces.reduce((best, p) =>
    p.y + 0.24 * p.z - 0.13 * Math.abs(p.x) > best.y + 0.24 * best.z - 0.13 * Math.abs(best.x) ? p : best,
  );
  const i = pieces.indexOf(nearest);
  pieces[i] = pieces[0];
  pieces[0] = nearest;
  return pieces;
}

// Product origins are at their base. Keep the same pose as a bag moves between
// the shopper, trolley, scale and conveyor, without running a physics solver.
export function inBag(id: string, key: number, slot: number) {
  const random = rng(key * 7919 + slot * 31);
  const jitter = (span: number) => (random() - 0.5) * span;
  const flip = slot % 2 ? Math.PI : 0;
  if (id === 'cucumber') {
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
